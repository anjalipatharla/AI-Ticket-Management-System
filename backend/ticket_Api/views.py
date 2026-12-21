
# Standard Python imports
from datetime import timedelta
from django.utils import timezone
from django.db.models import F

# Django imports
from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.shortcuts import get_object_or_404
from .ai_services.complaint_classifier import classify_complaint
from .ai_services.reply_generator import generate_reply
from .audit import log_audit_event

# Django REST Framework imports
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from .notifications import send_notification_email

# Accounts app imports
from accounts.models import UserProfile
from accounts.permissions import (
    IsAgentOrAbove,
    IsCustomer,
    IsSupportAgent,
    IsApplicationAdmin,
)

# Ticket API model imports
from .models import (
    Complaint,
    Ticket,
    TicketHistory,
    SLAPolicy,
    TicketSLA,
    KnowledgeCategory,
    KnowledgeArticle,
    FAQ,
    TicketMessage,
    AuditLog,
)

# Ticket API serializer imports
from .serializers import (
    ComplaintSerializer,
    TicketAssignmentSerializer,
    TicketHistorySerializer,
    TicketSerializer,
    TicketUpdateSerializer,
    KnowledgeCategorySerializer,
    KnowledgeArticleSerializer,
    FAQSerializer,
    TicketMessageSerializer,
    AuditLogSerializer,
)

import logging
logger = logging.getLogger(__name__)


# 1. Customer submits a complaint

class ComplaintCreateView(generics.CreateAPIView):

    serializer_class = ComplaintSerializer
    permission_classes = [IsCustomer]

    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # 1. Get complaint details
        subject = serializer.validated_data["subject"]
        description = serializer.validated_data["description"]

        # 2. Ask Gemini to classify the complaint
        try:
            ai_result = classify_complaint(subject, description)
        except Exception:
            logger.exception("Gemini AI classification failed.")

            ai_result = {
                "category": "OTHER",
                "priority": "MEDIUM",
                "sentiment": "NEUTRAL",
                "summary": "AI classification is currently unavailable."
            }

        # 3. Save complaint using AI-suggested category
        complaint = serializer.save(
            customer=request.user,
            category=ai_result["category"],
            ai_suggested_priority=ai_result["priority"],
            ai_sentiment=ai_result["sentiment"],
            ai_summary=ai_result["summary"]
        )
        logger.info(
            "Complaint created successfully. complaint_id=%s user_id=%s category=%s",
            complaint.id,
            request.user.id,
            complaint.category
        )
        log_audit_event(
            request=request,
            action="COMPLAINT_CREATED",
            entity_type="Complaint",
            entity_id=complaint.id,
            description="Customer submitted a new complaint.",
            metadata={
                "category": complaint.category,
                "priority": complaint.ai_suggested_priority
            }
        )
        transaction.on_commit(
            lambda: send_notification_email(
                subject="Your complaint has been received",
                message=(
                    f"Hello {request.user.username},\n\n"
                    "Your complaint has been submitted successfully.\n\n"
                    f"Complaint ID: {complaint.id}\n"
                    f"Category: {complaint.category}\n"
                    f"Subject: {complaint.subject}\n\n"
                    "Our support team will review your complaint."
                ),
                recipient_email=request.user.email,
            )
        )

        # 4. Prepare API response
        response_data = {
            "complaint": self.get_serializer(complaint).data,
            "ai_classification": ai_result
        }

        headers = self.get_success_headers(serializer.data)

        return Response(response_data, status=status.HTTP_201_CREATED, headers=headers)


# 2. Customer views their own complaints
class MyComplaintsView(generics.ListAPIView):

    serializer_class = ComplaintSerializer
    permission_classes = [IsCustomer]

    def get_queryset(self):
        return Complaint.objects.filter(
            customer=self.request.user
        ).select_related(
            "customer"
        ).order_by("-created_at")

# 3. Users view an individual complaint according to their role


class ComplaintDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, complaint_id):

        complaint = get_object_or_404(
            Complaint.objects.select_related("customer"),
            pk=complaint_id
        )

        profile = getattr(request.user, "profile", None)

        if not profile:
            raise PermissionDenied(
                "User profile not found."
            )

        # Customers can view only their own complaints
        if profile.role == UserProfile.Role.CUSTOMER:
            if complaint.customer_id != request.user.id:
                raise PermissionDenied(
                    "You cannot access this complaint."
                )

        # Agents can view complaints linked to tickets assigned to them
        elif profile.role == UserProfile.Role.AGENT:
            assigned_ticket_exists = Ticket.objects.filter(
                complaint=complaint,
                assigned_agent=request.user
            ).exists()

            if not assigned_ticket_exists:
                raise PermissionDenied(
                    "This complaint is not assigned to you."
                )

        # Admins can view all complaints
        elif profile.role != UserProfile.Role.ADMIN:
            raise PermissionDenied(
                "You do not have permission to view this complaint."
            )

        serializer = ComplaintSerializer(complaint)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )
# 3. Agent views pending customer complaints


class PendingComplaintsView(generics.ListAPIView):

    serializer_class = ComplaintSerializer
    permission_classes = [IsAgentOrAbove]

    def get_queryset(self):
        return Complaint.objects.filter(
            status=Complaint.Status.PENDING
        ).select_related("customer").order_by("-created_at")


# 4. Agent converts a complaint into a ticket
#    and automatically creates its SLA record
class ConvertComplaintToTicketView(APIView):

    permission_classes = [IsSupportAgent]

    def post(self, request, complaint_id):

        with transaction.atomic():

            # Get and lock the complaint
            complaint = get_object_or_404(
                Complaint.objects.select_for_update(),
                id=complaint_id
            )

            # Get priority from Agent, otherwise use Gemini suggestion
            priority = request.data.get("priority")

            if priority is None:
                priority = complaint.ai_suggested_priority or Ticket.Priority.MEDIUM

            # Validate priority
            if priority not in Ticket.Priority.values:
                return Response(
                    {"error": "Invalid ticket priority."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Prevent duplicate conversion
            if (
                complaint.status != Complaint.Status.PENDING
                or Ticket.objects.filter(complaint=complaint).exists()
            ):
                return Response(
                    {"error": "This complaint has already been converted."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 1. Find the active SLA policy BEFORE creating the ticket
            sla_policy = SLAPolicy.objects.filter(
                priority=priority,
                is_active=True
            ).first()

            if not sla_policy:
                return Response(
                    {
                        "error": (
                            f"No active SLA policy configured "
                            f"for {priority} priority."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 2. Create the ticket
            ticket = Ticket.objects.create(
                complaint=complaint,
                customer=complaint.customer,
                assigned_agent=request.user,
                subject=complaint.subject,
                description=complaint.description,
                category=complaint.category,
                priority=priority
            )

            # 3. Calculate response and resolution deadlines
            response_deadline = (
                ticket.created_at
                + timedelta(
                    minutes=sla_policy.response_time_minutes
                )
            )

            resolution_deadline = (
                ticket.created_at
                + timedelta(
                    minutes=sla_policy.resolution_time_minutes
                )
            )

            # 4. Create SLA tracking record
            TicketSLA.objects.create(
                ticket=ticket,
                policy=sla_policy,
                response_target_minutes=(
                    sla_policy.response_time_minutes
                ),
                resolution_target_minutes=(
                    sla_policy.resolution_time_minutes
                ),
                response_deadline=response_deadline,
                resolution_deadline=resolution_deadline
            )

            # 5. Record initial ticket creation
            ticket.history.create(
                action=TicketHistory.Action.CREATED,
                changed_by=request.user,
                new_value=ticket.ticket_number,
                comment="Ticket created from customer complaint."
            )

            # Record priority selection during ticket creation
            ticket.history.create(
                action=TicketHistory.Action.PRIORITY_CHANGED,
                changed_by=request.user,
                old_value=complaint.ai_suggested_priority or "NONE",
                new_value=priority,
                comment=(
                    "Agent overrode AI-suggested priority."
                    if request.data.get("priority") is not None
                    else "Priority selected using AI suggestion or MEDIUM fallback."
                )

            )

            # 6. Record initial Agent assignment
            ticket.history.create(
                action=TicketHistory.Action.ASSIGNED,
                changed_by=request.user,
                new_value=request.user.username,
                comment="Ticket initially assigned to converting agent."
            )
            log_audit_event(
                request=request,
                action="TICKET_ASSIGNED",
                entity_type="Ticket",
                entity_id=ticket.ticket_number,
                description="Ticket initially assigned to converting agent.",
                metadata={
                    "assigned_to": request.user.username
                }
            )

            # 7. Update complaint status
            complaint.status = Complaint.Status.CONVERTED
            complaint.save(
                update_fields=["status", "updated_at"]
            )
            log_audit_event(
                request=request,
                action="TICKET_CREATED",
                entity_type="Ticket",
                entity_id=ticket.ticket_number,
                description="Ticket created from customer complaint.",
                metadata={
                    "complaint_id": complaint.id,
                    "priority": ticket.priority
                }
            )
            transaction.on_commit(
                lambda: send_notification_email(
                    subject="Your complaint has been converted into a support ticket",
                    message=(
                        f"Hello {complaint.customer.username},\n\n"
                        "Your complaint has been successfully converted into a support ticket.\n\n"
                        f"Complaint ID: {complaint.id}\n"
                        f"Ticket Number: {ticket.ticket_number}\n"
                        f"Category: {ticket.category}\n"
                        f"Priority: {ticket.priority}\n\n"
                        "Our support team will review your ticket and assist you."
                    ),
                    recipient_email=complaint.customer.email,
                )
            )
            logger.info(
                "Complaint converted into ticket successfully. "
                "complaint_id=%s ticket_number=%s agent_id=%s",
                complaint.id,
                ticket.ticket_number,
                request.user.id
            )

        return Response(
            TicketSerializer(ticket).data,
            status=status.HTTP_201_CREATED
        )


# 5. Users view tickets according to their application role
class TicketListView(generics.ListAPIView):

    serializer_class = TicketSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        user = self.request.user
        profile = getattr(user, "profile", None)

        if not profile:
            return Ticket.objects.none()

        if profile.role == UserProfile.Role.CUSTOMER:
            return Ticket.objects.filter(
                customer=user
            ).select_related(
                "complaint",
                "customer",
                "assigned_agent"
            ).order_by("-created_at")

        if profile.role == UserProfile.Role.AGENT:
            return Ticket.objects.filter(
                assigned_agent=user
            ).select_related(
                "complaint",
                "customer",
                "assigned_agent"
            ).order_by("-created_at")

        if profile.role == UserProfile.Role.ADMIN:
            return Ticket.objects.select_related(
                "complaint",
                "customer",
                "assigned_agent"
            ).order_by("-created_at")

        return Ticket.objects.none()

# Helper function: Check whether a user can access a ticket


def get_accessible_ticket(user, ticket_id):

    ticket = get_object_or_404(
        Ticket.objects.select_related(
            "complaint",
            "customer",
            "assigned_agent"
        ),
        pk=ticket_id
    )
    profile = getattr(user, "profile", None)

    if not profile:
        raise PermissionDenied("User profile not found.")

    if profile.role == UserProfile.Role.ADMIN:
        return ticket

    if (
        profile.role == UserProfile.Role.CUSTOMER
        and ticket.customer_id == user.id
    ):
        return ticket

    if (
        profile.role == UserProfile.Role.AGENT
        and ticket.assigned_agent_id == user.id
    ):
        return ticket

    raise PermissionDenied("You do not have access to this ticket.")


class TicketMessageListCreateView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, ticket_id):

        ticket = get_accessible_ticket(request.user, ticket_id)

        messages = ticket.messages.select_related(
            "sender",
            "ticket"
        ).all()

        serializer = TicketMessageSerializer(
            messages,
            many=True
        )

        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, ticket_id):

        ticket = get_accessible_ticket(request.user, ticket_id)

        serializer = TicketMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():

            # Save the actual conversation message
            message = serializer.save(
                ticket=ticket,
                sender=request.user
            )

            profile = getattr(request.user, "profile", None)

            # Only the assigned Agent's first reply counts
            if (
                profile
                and profile.role == UserProfile.Role.AGENT
                and ticket.assigned_agent_id == request.user.id
            ):

                sla = TicketSLA.objects.select_for_update().filter(
                    ticket=ticket
                ).first()

                if sla and not sla.first_response_at:

                    first_response_time = timezone.now()

                    sla.first_response_at = first_response_time
                    sla.last_checked_at = first_response_time

                    if first_response_time <= sla.response_deadline:
                        sla.response_status = TicketSLA.Status.MET
                    else:
                        sla.response_status = TicketSLA.Status.BREACHED

                    sla.save(
                        update_fields=[
                            "first_response_at",
                            "response_status",
                            "last_checked_at",
                            "updated_at"
                        ]
                    )

                    ticket.history.create(
                        action=TicketHistory.Action.FIRST_RESPONSE_RECORDED,
                        changed_by=request.user,
                        new_value=first_response_time.isoformat(),
                        comment=(
                            "First response recorded through ticket messaging. "
                            f"SLA status: {sla.response_status}."
                        )
                    )

                    log_audit_event(
                        request=request,
                        action="FIRST_RESPONSE_RECORDED",
                        entity_type="Ticket",
                        entity_id=ticket.ticket_number,
                        description="Assigned agent's first response recorded.",
                        metadata={
                            "response_status": sla.response_status
                        }
                    )

                    # Log first response only after transaction commits
                    transaction.on_commit(
                        lambda response_status=sla.response_status: logger.info(
                            "First response recorded through ticket messaging. "
                            "ticket_number=%s agent_id=%s response_status=%s",
                            ticket.ticket_number,
                            request.user.id,
                            response_status
                        )
                    )

        # Log successful message creation after transaction commits
        logger.info(
            "Ticket message created successfully. "
            "message_id=%s ticket_number=%s sender_id=%s",
            message.id,
            ticket.ticket_number,
            request.user.id
        )

        # Notify customer only after the database transaction commits
        if (
            profile
            and profile.role == UserProfile.Role.AGENT
            and ticket.assigned_agent_id == request.user.id
        ):
            transaction.on_commit(
                lambda: send_notification_email(
                    subject="Your support agent has replied",
                    message=(
                        f"Hello {ticket.customer.username},\n\n"
                        "Your support agent has sent a new reply to your ticket.\n\n"
                        f"Ticket Number: {ticket.ticket_number}\n"
                        f"Agent: {request.user.username}\n"
                        f"Category: {ticket.category}\n\n"
                        "Please log in to your account to view the reply "
                        "and continue the conversation."
                    ),
                    recipient_email=ticket.customer.email,
                )
            )

        return Response(
            TicketMessageSerializer(message).data,
            status=status.HTTP_201_CREATED
        )


class AIReplyGenerationView(APIView):

    permission_classes = [IsAgentOrAbove]

    def post(self, request, ticket_id):

        ticket = get_accessible_ticket(
            request.user,
            ticket_id
        )

        messages = ticket.messages.select_related(
            "sender"
        ).order_by("created_at", "id")

        try:
            suggested_reply = generate_reply(
                ticket,
                messages
            )

        except Exception:
            logger.exception(
                "AI reply generation failed for ticket %s",
                ticket.ticket_number
            )

            return Response(
                {
                    "error": "AI reply generation is currently unavailable."
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        log_audit_event(
            request=request,
            action="AI_REPLY_GENERATED",
            entity_type="Ticket",
            entity_id=ticket.ticket_number,
            description="AI reply suggestion generated successfully."
        )

        return Response(
            {
                "ticket_number": ticket.ticket_number,
                "suggested_reply": suggested_reply
            },
            status=status.HTTP_200_OK
        )
# 6. Users view individual ticket details


class TicketDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, ticket_id):

        ticket = get_accessible_ticket(request.user, ticket_id)
        serializer = TicketSerializer(ticket)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# 7. Admin and assigned Agent update ticket status and priority
class TicketUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, ticket_id):

        ticket = get_object_or_404(
            Ticket.objects.select_related(
                "complaint",
                "customer",
                "assigned_agent"
            ),
            pk=ticket_id
        )

        profile = getattr(request.user, "profile", None)
        role = profile.role if profile else None

        if role != UserProfile.Role.ADMIN and not (
            role == UserProfile.Role.AGENT
            and ticket.assigned_agent_id == request.user.id
        ):
            return Response(
                {"detail": "You cannot update this ticket."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = TicketUpdateSerializer(
            ticket,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)

        with transaction.atomic():

            old_status = ticket.status
            old_priority = ticket.priority

            ticket = serializer.save()
            # Recalculate SLA when ticket priority changes
            if old_priority != ticket.priority:
                sla = TicketSLA.objects.select_for_update().filter(
                    ticket=ticket
                ).first()

                if sla:
                    new_policy = SLAPolicy.objects.filter(
                        priority=ticket.priority,
                        is_active=True
                    ).first()

                    if not new_policy:
                        raise ValidationError(
                            {
                                "priority": (
                                    "No active SLA policy exists for this priority."
                                )
                            }
                        )

                    now = timezone.now()

                    sla.policy = new_policy
                    sla.response_target_minutes = new_policy.response_time_minutes
                    sla.resolution_target_minutes = new_policy.resolution_time_minutes
                    sla.last_checked_at = now

                    # Restart response SLA only if the first response has not happened.
                    if not sla.first_response_at:
                        sla.response_deadline = (
                            now + timedelta(
                                minutes=new_policy.response_time_minutes
                            )
                        )
                        sla.response_status = TicketSLA.Status.PENDING

                    # Restart resolution SLA only if the ticket is not resolved.
                    if not sla.resolved_at:
                        sla.resolution_deadline = (
                            now + timedelta(
                                minutes=new_policy.resolution_time_minutes
                            )
                        )
                        sla.resolution_status = TicketSLA.Status.PENDING

                    sla.save()

            # Start a fresh resolution SLA when a ticket is reopened
            if (
                old_status in [
                    Ticket.Status.RESOLVED,
                    Ticket.Status.CLOSED
                ]
                and ticket.status not in [
                    Ticket.Status.RESOLVED,
                    Ticket.Status.CLOSED
                ]
            ):
                sla = TicketSLA.objects.select_for_update().filter(
                    ticket=ticket
                ).first()

                if sla:
                    now = timezone.now()

                    sla.resolved_at = None
                    sla.resolution_deadline = (
                        now + timedelta(minutes=sla.resolution_target_minutes)
                    )
                    sla.resolution_status = TicketSLA.Status.PENDING
                    sla.last_checked_at = now

                    sla.save(
                        update_fields=[
                            "resolved_at",
                            "resolution_deadline",
                            "resolution_status",
                            "last_checked_at",
                            "updated_at"
                        ]
                    )

            # Record resolution SLA when ticket is resolved or closed
            if (
                old_status != ticket.status
                and ticket.status in [
                    Ticket.Status.RESOLVED,
                    Ticket.Status.CLOSED
                ]
            ):
                sla = TicketSLA.objects.select_for_update().filter(
                    ticket=ticket
                ).first()

                # Older tickets may not have SLA records
                if sla and not sla.resolved_at:

                    resolution_time = timezone.now()

                    sla.resolved_at = resolution_time
                    sla.last_checked_at = resolution_time

                    if resolution_time <= sla.resolution_deadline:
                        sla.resolution_status = TicketSLA.Status.MET
                    else:
                        sla.resolution_status = TicketSLA.Status.BREACHED

                    sla.save(
                        update_fields=[
                            "resolved_at",
                            "resolution_status",
                            "last_checked_at",
                            "updated_at"
                        ]
                    )

            # Record status changes
            if old_status != ticket.status:
                ticket.history.create(
                    action=TicketHistory.Action.STATUS_CHANGED,
                    changed_by=request.user,
                    old_value=old_status,
                    new_value=ticket.status
                )
                log_audit_event(
                    request=request,
                    action="TICKET_STATUS_CHANGED",
                    entity_type="Ticket",
                    entity_id=ticket.ticket_number,
                    description="Ticket status updated.",
                    metadata={
                        "old_status": old_status,
                        "new_status": ticket.status
                    }
                )
                transaction.on_commit(
                    lambda old=old_status, new=ticket.status: logger.info(
                        "Ticket status updated successfully. "
                        "ticket_number=%s old_status=%s new_status=%s user_id=%s",
                        ticket.ticket_number,
                        old,
                        new,
                        request.user.id
                    )
                )

            # Record priority changes
            if old_priority != ticket.priority:
                ticket.history.create(
                    action=TicketHistory.Action.PRIORITY_CHANGED,
                    changed_by=request.user,
                    old_value=old_priority,
                    new_value=ticket.priority
                )
                log_audit_event(
                    request=request,
                    action="TICKET_PRIORITY_CHANGED",
                    entity_type="Ticket",
                    entity_id=ticket.ticket_number,
                    description="Ticket priority updated.",
                    metadata={
                        "old_priority": old_priority,
                        "new_priority": ticket.priority
                    }
                )
                transaction.on_commit(
                    lambda old=old_priority, new=ticket.priority: logger.info(
                        "Ticket priority updated successfully. "
                        "ticket_number=%s old_priority=%s new_priority=%s user_id=%s",
                        ticket.ticket_number,
                        old,
                        new,
                        request.user.id
                    )
                )
            # Notify customer when ticket status changes
            if old_status != ticket.status:
                transaction.on_commit(
                    lambda: send_notification_email(
                        subject="Your support ticket status has been updated",
                        message=(
                            f"Hello {ticket.customer.username},\n\n"
                            "The status of your support ticket has been updated.\n\n"
                            f"Ticket Number: {ticket.ticket_number}\n"
                            f"Previous Status: {old_status}\n"
                            f"New Status: {ticket.status}\n"
                            f"Priority: {ticket.priority}\n\n"
                            "Please contact our support team if you need further assistance."
                        ),
                        recipient_email=ticket.customer.email,
                    )
                )
            return Response(
                TicketSerializer(ticket).data,
                status=status.HTTP_200_OK
            )


# 8. Admin assigns or reassigns a ticket to an Agent
class TicketAssignmentView(APIView):

    permission_classes = [IsAuthenticated]

    def patch(self, request, ticket_id):

        profile = getattr(request.user, "profile", None)

        if not profile or profile.role != UserProfile.Role.ADMIN:
            return Response(
                {"detail": "Only Admin can assign or reassign tickets."},
                status=status.HTTP_403_FORBIDDEN
            )

        ticket = get_object_or_404(
            Ticket.objects.select_related(
                "complaint",
                "customer",
                "assigned_agent"
            ),
            pk=ticket_id
        )

        serializer = TicketAssignmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        new_agent = serializer.validated_data["agent"]
        old_agent = ticket.assigned_agent

        if old_agent.id == new_agent.id:
            return Response(
                {"detail": "Ticket is already assigned to this Agent."},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():

            ticket.assigned_agent = new_agent
            ticket.save(
                update_fields=["assigned_agent", "updated_at"]
            )

            # Record Agent reassignment
            ticket.history.create(
                action=TicketHistory.Action.REASSIGNED,
                changed_by=request.user,
                old_value=old_agent.username,
                new_value=new_agent.username
            )
            log_audit_event(
                request=request,
                action="TICKET_REASSIGNED",
                entity_type="Ticket",
                entity_id=ticket.ticket_number,
                description="Ticket reassigned to another support agent.",
                metadata={
                    "previous_agent": old_agent.username,
                    "new_agent": new_agent.username
                }
            )
            # Send assignment notifications after the transaction commits

            def send_assignment_notifications():

                # Notify customer about ticket assignment
                send_notification_email(
                    subject="Your support ticket has been assigned",
                    message=(
                        f"Hello {ticket.customer.username},\n\n"
                        "Your support ticket has been assigned to a support agent.\n\n"
                        f"Ticket Number: {ticket.ticket_number}\n"
                        f"Assigned Agent: {new_agent.username}\n"
                        f"Category: {ticket.category}\n"
                        f"Priority: {ticket.priority}\n\n"
                        "Our support team will assist you with your issue."
                    ),
                    recipient_email=ticket.customer.email,
                )

                # Notify newly assigned agent
                send_notification_email(
                    subject="A support ticket has been assigned to you",
                    message=(
                        f"Hello {new_agent.username},\n\n"
                        "A support ticket has been assigned to you.\n\n"
                        f"Ticket Number: {ticket.ticket_number}\n"
                        f"Customer: {ticket.customer.username}\n"
                        f"Category: {ticket.category}\n"
                        f"Priority: {ticket.priority}\n\n"
                        "Please review the ticket and assist the customer."
                    ),
                    recipient_email=new_agent.email,
                )

                # Notify previous agent only during reassignment
                if old_agent:
                    send_notification_email(
                        subject="A support ticket has been reassigned",
                        message=(
                            f"Hello {old_agent.username},\n\n"
                            "A ticket previously assigned to you has been reassigned.\n\n"
                            f"Ticket Number: {ticket.ticket_number}\n"
                            f"New Assigned Agent: {new_agent.username}\n\n"
                            "You are no longer responsible for this ticket."
                        ),
                        recipient_email=old_agent.email,
                    )

            def log_assignment_success():
                logger.info(
                    "Ticket reassigned successfully. "
                    "ticket_number=%s previous_agent_id=%s new_agent_id=%s admin_id=%s",
                    ticket.ticket_number,
                    old_agent.id,
                    new_agent.id,
                    request.user.id
                )
            transaction.on_commit(log_assignment_success)
            transaction.on_commit(send_assignment_notifications)
        return Response(
            TicketSerializer(ticket).data,
            status=status.HTTP_200_OK
        )

# 9. Users view ticket history


class TicketHistoryView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, ticket_id):

        ticket = get_accessible_ticket(request.user, ticket_id)

        history = ticket.history.select_related(
            "changed_by",
            "ticket"
        )

        serializer = TicketHistorySerializer(
            history,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    # 10. Assigned Agent records the first response


# 10. Assigned Agent records the first response

class FirstResponseView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, ticket_id):

        ticket = get_object_or_404(Ticket, pk=ticket_id)

        profile = getattr(request.user, "profile", None)

        # Only the assigned Agent can record the first response
        if (
            not profile
            or profile.role != UserProfile.Role.AGENT
            or ticket.assigned_agent_id != request.user.id
        ):
            return Response(
                {"detail": "Only the assigned Agent can record the first response."},
                status=status.HTTP_403_FORBIDDEN
            )

        with transaction.atomic():

            # Lock SLA record to prevent duplicate first responses
            sla = TicketSLA.objects.select_for_update().filter(
                ticket=ticket
            ).first()

            if not sla:
                return Response(
                    {"error": "SLA tracking record not found."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if sla.first_response_at:
                return Response(
                    {"error": "First response has already been recorded."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Record the first response time
            first_response_time = timezone.now()

            sla.first_response_at = first_response_time
            sla.last_checked_at = first_response_time

            # Check whether response SLA was met
            if first_response_time <= sla.response_deadline:
                sla.response_status = TicketSLA.Status.MET
            else:
                sla.response_status = TicketSLA.Status.BREACHED

            sla.save(
                update_fields=[
                    "first_response_at",
                    "response_status",
                    "last_checked_at",
                    "updated_at"
                ]
            )

            # Record the action in ticket history
            ticket.history.create(
                action=TicketHistory.Action.FIRST_RESPONSE_RECORDED,
                changed_by=request.user,
                new_value=first_response_time.isoformat(),
                comment=f"First response recorded. SLA status: {sla.response_status}."
            )

            log_audit_event(
                request=request,
                action="FIRST_RESPONSE_RECORDED",
                entity_type="Ticket",
                entity_id=ticket.ticket_number,
                description="Assigned agent's first response recorded.",
                metadata={
                    "response_status": sla.response_status
                }
            )

        # Log success after the transaction commits
        logger.info(
            "Ticket first response recorded successfully. "
            "ticket_number=%s agent_id=%s response_status=%s",
            ticket.ticket_number,
            request.user.id,
            sla.response_status
        )

        return Response(
            {
                "message": "First response recorded successfully.",
                "ticket_number": ticket.ticket_number,
                "first_response_at": sla.first_response_at,
                "response_deadline": sla.response_deadline,
                "response_status": sla.response_status
            },
            status=status.HTTP_200_OK
        )


class KnowledgeCategoryListCreateView(generics.ListCreateAPIView):

    serializer_class = KnowledgeCategorySerializer

    queryset = KnowledgeCategory.objects.all()

    def get_permissions(self):

        if self.request.method == "POST":
            return [IsAgentOrAbove()]

        return [IsAuthenticated()]

    def perform_create(self, serializer):

        category = serializer.save()

        log_audit_event(
            request=self.request,
            action="KNOWLEDGE_CATEGORY_CREATED",
            entity_type="KnowledgeCategory",
            entity_id=category.id,
            description="Knowledge base category created."
        )


class KnowledgeArticleListCreateView(generics.ListCreateAPIView):

    serializer_class = KnowledgeArticleSerializer

    def get_queryset(self):

        user = self.request.user
        profile = getattr(user, "profile", None)

        if profile and profile.role in {
            UserProfile.Role.AGENT,
            UserProfile.Role.ADMIN,
        }:
            return KnowledgeArticle.objects.select_related(
                "category", "author"
            ).all()

        return KnowledgeArticle.objects.select_related(
            "category", "author"
        ).filter(
            status=KnowledgeArticle.Status.PUBLISHED
        )

    def get_permissions(self):

        if self.request.method == "POST":
            return [IsAgentOrAbove()]

        return [IsAuthenticated()]

    def perform_create(self, serializer):

        article = serializer.save(author=self.request.user)

        log_audit_event(
            request=self.request,
            action="KNOWLEDGE_ARTICLE_CREATED",
            entity_type="KnowledgeArticle",
            entity_id=article.id,
            description="Knowledge base article created.",
            metadata={
                "title": article.title,
                "category": article.category.name
            }
        )


class FAQListCreateView(generics.ListCreateAPIView):

    serializer_class = FAQSerializer

    def get_queryset(self):

        user = self.request.user
        profile = getattr(user, "profile", None)

        if profile and profile.role in {
            UserProfile.Role.AGENT,
            UserProfile.Role.ADMIN,
        }:
            return FAQ.objects.select_related(
                "category", "author"
            ).all()

        return FAQ.objects.select_related(
            "category", "author"
        ).filter(
            status=FAQ.Status.PUBLISHED
        )

    def get_permissions(self):

        if self.request.method == "POST":
            return [IsAgentOrAbove()]

        return [IsAuthenticated()]

    def perform_create(self, serializer):

        faq = serializer.save(author=self.request.user)

        log_audit_event(
            request=self.request,
            action="FAQ_CREATED",
            entity_type="FAQ",
            entity_id=faq.id,
            description="FAQ created.",
            metadata={
                "question": faq.question,
                "category": faq.category.name
            }
        )


class KnowledgeCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = KnowledgeCategorySerializer
    queryset = KnowledgeCategory.objects.all()

    def get_permissions(self):

        if self.request.method in ["PUT", "PATCH"]:
            return [IsAgentOrAbove()]

        if self.request.method == "DELETE":
            return [IsApplicationAdmin()]

        return [IsAuthenticated()]

    def perform_update(self, serializer):

        category = serializer.save()

        log_audit_event(
            request=self.request,
            action="KNOWLEDGE_CATEGORY_UPDATED",
            entity_type="KnowledgeCategory",
            entity_id=category.id,
            description="Knowledge base category updated."
        )

    def perform_destroy(self, instance):

        category_id = instance.id
        category_name = instance.name

        with transaction.atomic():

            instance.delete()

            log_audit_event(
                request=self.request,
                action="KNOWLEDGE_CATEGORY_DELETED",
                entity_type="KnowledgeCategory",
                entity_id=category_id,
                description="Knowledge base category deleted.",
                metadata={
                    "category_name": category_name
                }
            )


class KnowledgeArticleDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = KnowledgeArticleSerializer

    def retrieve(self, request, *args, **kwargs):
        article = self.get_object()

        type(article).objects.filter(pk=article.pk).update(
            views_count=F("views_count") + 1
        )

        article.refresh_from_db(fields=["views_count"])

        serializer = self.get_serializer(article)
        return Response(serializer.data)

    def get_queryset(self):

        user = self.request.user
        profile = getattr(user, "profile", None)

        queryset = KnowledgeArticle.objects.select_related(
            "category", "author"
        )

        if profile and profile.role in {
            UserProfile.Role.AGENT,
            UserProfile.Role.ADMIN,
        }:
            return queryset

        return queryset.filter(
            status=KnowledgeArticle.Status.PUBLISHED
        )

    def get_permissions(self):

        if self.request.method in ["PUT", "PATCH"]:
            return [IsAgentOrAbove()]

        if self.request.method == "DELETE":
            return [IsApplicationAdmin()]

        return [IsAuthenticated()]

    def perform_update(self, serializer):

        article = serializer.save()

        log_audit_event(
            request=self.request,
            action="KNOWLEDGE_ARTICLE_UPDATED",
            entity_type="KnowledgeArticle",
            entity_id=article.id,
            description="Knowledge base article updated.",
            metadata={
                "title": article.title,
                "category": article.category.name,
                "status": article.status
            }
        )

    def perform_destroy(self, instance):

        article_id = instance.id
        article_title = instance.title
        category_name = instance.category.name

        with transaction.atomic():

            instance.delete()

            log_audit_event(
                request=self.request,
                action="KNOWLEDGE_ARTICLE_DELETED",
                entity_type="KnowledgeArticle",
                entity_id=article_id,
                description="Knowledge base article deleted.",
                metadata={
                    "title": article_title,
                    "category": category_name
                }
            )


class FAQDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = FAQSerializer

    def retrieve(self, request, *args, **kwargs):
        faq = self.get_object()

        type(faq).objects.filter(pk=faq.pk).update(
            views_count=F("views_count") + 1
        )

        faq.refresh_from_db(fields=["views_count"])

        serializer = self.get_serializer(faq)
        return Response(serializer.data)

    def get_queryset(self):

        user = self.request.user
        profile = getattr(user, "profile", None)

        queryset = FAQ.objects.select_related(
            "category", "author"
        )

        if profile and profile.role in {
            UserProfile.Role.AGENT,
            UserProfile.Role.ADMIN,
        }:
            return queryset

        return queryset.filter(
            status=FAQ.Status.PUBLISHED
        )

    def get_permissions(self):

        if self.request.method in ["PUT", "PATCH"]:
            return [IsAgentOrAbove()]

        if self.request.method == "DELETE":
            return [IsApplicationAdmin()]

        return [IsAuthenticated()]

    def perform_update(self, serializer):

        faq = serializer.save()

        log_audit_event(
            request=self.request,
            action="FAQ_UPDATED",
            entity_type="FAQ",
            entity_id=faq.id,
            description="FAQ updated.",
            metadata={
                "question": faq.question,
                "category": faq.category.name,
                "status": faq.status
            }
        )

    def perform_destroy(self, instance):

        faq_id = instance.id
        faq_question = instance.question
        category_name = instance.category.name

        with transaction.atomic():

            instance.delete()

            log_audit_event(
                request=self.request,
                action="FAQ_DELETED",
                entity_type="FAQ",
                entity_id=faq_id,
                description="FAQ deleted.",
                metadata={
                    "question": faq_question,
                    "category": category_name
                }
            )


class KnowledgeArticlePublishView(generics.GenericAPIView):

    queryset = KnowledgeArticle.objects.all()
    serializer_class = KnowledgeArticleSerializer
    permission_classes = [IsApplicationAdmin]

    def post(self, request, *args, **kwargs):

        with transaction.atomic():

            lookup_url_kwarg = self.lookup_url_kwarg or self.lookup_field
            lookup_value = self.kwargs[lookup_url_kwarg]

            queryset = self.filter_queryset(
                self.get_queryset().select_for_update()
            )

            article = queryset.filter(
                **{self.lookup_field: lookup_value}
            ).first()

            if article is None:
                return Response(
                    {"detail": "Not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            self.check_object_permissions(request, article)

            if article.status == KnowledgeArticle.Status.PUBLISHED:
                return Response(
                    {"message": "Article is already published."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            article.status = KnowledgeArticle.Status.PUBLISHED
            article.published_at = timezone.now()

            article.save(
                update_fields=["status", "published_at", "updated_at"]
            )

            log_audit_event(
                request=request,
                action="KNOWLEDGE_ARTICLE_PUBLISHED",
                entity_type="KnowledgeArticle",
                entity_id=article.id,
                description="Knowledge base article published."
            )

            return Response(
                {
                    "message": "Article published successfully.",
                    "article": self.get_serializer(article).data
                },
                status=status.HTTP_200_OK
            )


class FAQPublishView(generics.GenericAPIView):

    queryset = FAQ.objects.all()
    serializer_class = FAQSerializer
    permission_classes = [IsApplicationAdmin]

    def post(self, request, *args, **kwargs):

        with transaction.atomic():

            lookup_url_kwarg = self.lookup_url_kwarg or self.lookup_field
            lookup_value = self.kwargs[lookup_url_kwarg]

            queryset = self.filter_queryset(
                self.get_queryset().select_for_update()
            )

            faq = queryset.filter(
                **{self.lookup_field: lookup_value}
            ).first()

            if faq is None:
                return Response(
                    {"detail": "Not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            self.check_object_permissions(request, faq)

            if faq.status == FAQ.Status.PUBLISHED:
                return Response(
                    {"message": "FAQ is already published."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            faq.status = FAQ.Status.PUBLISHED
            faq.published_at = timezone.now()

            faq.save(
                update_fields=["status", "published_at", "updated_at"]
            )

            log_audit_event(
                request=request,
                action="FAQ_PUBLISHED",
                entity_type="FAQ",
                entity_id=faq.id,
                description="FAQ published successfully."
            )

            return Response(
                {
                    "message": "FAQ published successfully.",
                    "faq": self.get_serializer(faq).data
                },
                status=status.HTTP_200_OK
            )


class AuditLogListView(generics.ListAPIView):

    serializer_class = AuditLogSerializer
    permission_classes = [IsApplicationAdmin]

    def get_queryset(self):
        return AuditLog.objects.select_related(
            "actor"
        ).all().order_by("-created_at")
