from django.db.models import Count
from django.utils import timezone
from datetime import timedelta
from django.contrib.auth import get_user_model
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from django.db import models
from accounts.models import UserProfile

from .models import (
    Complaint,
    Ticket,
    TicketSLA,
    TicketEscalation,
)
User = get_user_model()


class DashboardAnalyticsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user
        profile = getattr(user, "profile", None)

        if not profile:
            return Response(
                {"detail": "User profile not found."},
                status=403
            )

        # Customer dashboard: only their own data
        if profile.role == UserProfile.Role.CUSTOMER:

            tickets = Ticket.objects.filter(customer=user)
            complaints = Complaint.objects.filter(customer=user)

            data = {
                "role": "CUSTOMER",
                "total_tickets": tickets.count(),
                "open_tickets": tickets.filter(
                    status=Ticket.Status.OPEN
                ).count(),
                "in_progress_tickets": tickets.filter(
                    status=Ticket.Status.IN_PROGRESS
                ).count(),
                "resolved_tickets": tickets.filter(
                    status=Ticket.Status.RESOLVED
                ).count(),
                "closed_tickets": tickets.filter(
                    status=Ticket.Status.CLOSED
                ).count(),
                "total_complaints": complaints.count(),
                "pending_complaints": complaints.filter(
                    status=Complaint.Status.PENDING
                ).count(),
                "converted_complaints": complaints.filter(
                    status=Complaint.Status.CONVERTED
                ).count(),
            }

            return Response(data)

        # Agent dashboard: only tickets assigned to this agent
        if profile.role == UserProfile.Role.AGENT:

            tickets = Ticket.objects.filter(assigned_agent=user)

            data = {
                "role": "AGENT",
                "total_tickets": tickets.count(),
                "open_tickets": tickets.filter(
                    status=Ticket.Status.OPEN
                ).count(),
                "in_progress_tickets": tickets.filter(
                    status=Ticket.Status.IN_PROGRESS
                ).count(),
                "resolved_tickets": tickets.filter(
                    status=Ticket.Status.RESOLVED
                ).count(),
                "closed_tickets": tickets.filter(
                    status=Ticket.Status.CLOSED
                ).count(),
                "total_escalations": TicketEscalation.objects.filter(
                    ticket__in=tickets
                ).count(),
                "breached_slas": TicketSLA.objects.filter(
                    ticket__in=tickets
                ).filter(
                    models.Q(response_status=TicketSLA.Status.BREACHED) |
                    models.Q(resolution_status=TicketSLA.Status.BREACHED)
                ).count(),
            }

            return Response(data)

        # Admin dashboard: complete system data
        if profile.role == UserProfile.Role.ADMIN:

            tickets = Ticket.objects.all()
            complaints = Complaint.objects.all()

            data = {
                "role": "ADMIN",
                "total_tickets": tickets.count(),
                "open_tickets": tickets.filter(
                    status=Ticket.Status.OPEN
                ).count(),
                "in_progress_tickets": tickets.filter(
                    status=Ticket.Status.IN_PROGRESS
                ).count(),
                "resolved_tickets": tickets.filter(
                    status=Ticket.Status.RESOLVED
                ).count(),
                "closed_tickets": tickets.filter(
                    status=Ticket.Status.CLOSED
                ).count(),
                "total_complaints": complaints.count(),
                "pending_complaints": complaints.filter(
                    status=Complaint.Status.PENDING
                ).count(),
                "converted_complaints": complaints.filter(
                    status=Complaint.Status.CONVERTED
                ).count(),
                "total_escalations": TicketEscalation.objects.count(),
                "breached_slas": TicketSLA.objects.filter(
                    models.Q(response_status=TicketSLA.Status.BREACHED) |
                    models.Q(resolution_status=TicketSLA.Status.BREACHED)
                ).count(),
            }

            return Response(data)

        return Response(
            {"detail": "Invalid user role."},
            status=403
        )


class TicketAnalyticsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user
        profile = getattr(user, "profile", None)

        if not profile:
            return Response(
                {"detail": "User profile not found."},
                status=403
            )

        # Agents can see only their assigned tickets
        if profile.role == UserProfile.Role.AGENT:
            tickets = Ticket.objects.filter(assigned_agent=user)

        # Admins can see all tickets
        elif profile.role == UserProfile.Role.ADMIN:
            tickets = Ticket.objects.all()

        # Customers cannot access ticket analytics
        else:
            return Response(
                {"detail": "You do not have permission to access ticket analytics."},
                status=403
            )

        # Ticket counts grouped by status
        status_counts = {
            value: 0
            for value, label in Ticket.Status.choices
        }

        status_results = tickets.values("status").annotate(
            total=Count("id")
        )

        for item in status_results:
            status_counts[item["status"]] = item["total"]

        # Ticket counts grouped by priority
        priority_counts = {
            value: 0
            for value, label in Ticket.Priority.choices
        }

        priority_results = tickets.values("priority").annotate(
            total=Count("id")
        )

        for item in priority_results:
            priority_counts[item["priority"]] = item["total"]

        # Ticket counts grouped by category
        category_results = tickets.values("category").annotate(
            total=Count("id")
        )

        category_counts = {
            item["category"]: item["total"]
            for item in category_results
        }

        data = {
            "role": profile.role,
            "total_tickets": tickets.count(),
            "tickets_by_status": status_counts,
            "tickets_by_priority": priority_counts,
            "tickets_by_category": category_counts,
        }

        return Response(data)


class AgentAnalyticsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user
        profile = getattr(user, "profile", None)

        if not profile:
            return Response(
                {"detail": "User profile not found."},
                status=403
            )

        # Only admins can view agent analytics
        if profile.role != UserProfile.Role.ADMIN:
            return Response(
                {"detail": "You do not have permission to access agent analytics."},
                status=403
            )

        # Fetch all agents
        agents = list(
            User.objects.filter(
                profile__role=UserProfile.Role.AGENT
            ).values(
                "id", "username", "email"
            ).order_by("id")
        )

        # Aggregate ticket statistics by assigned agent
        ticket_stats = Ticket.objects.values(
            "assigned_agent_id"
        ).annotate(
            total=Count("id"),
            open_tickets=Count(
                "id",
                filter=models.Q(status=Ticket.Status.OPEN)
            ),
            in_progress_tickets=Count(
                "id",
                filter=models.Q(status=Ticket.Status.IN_PROGRESS)
            ),
            resolved_tickets=Count(
                "id",
                filter=models.Q(status=Ticket.Status.RESOLVED)
            ),
            closed_tickets=Count(
                "id",
                filter=models.Q(status=Ticket.Status.CLOSED)
            )
        )

        ticket_stats_map = {
            item["assigned_agent_id"]: item
            for item in ticket_stats
        }

        # Aggregate escalations by assigned agent
        escalation_stats = TicketEscalation.objects.values(
            "ticket__assigned_agent_id"
        ).annotate(
            total=Count("id")
        )

        escalation_stats_map = {
            item["ticket__assigned_agent_id"]: item["total"]
            for item in escalation_stats
        }

        # Aggregate breached SLAs by assigned agent
        breached_sla_stats = TicketSLA.objects.filter(
            models.Q(
                response_status=TicketSLA.Status.BREACHED
            ) |
            models.Q(
                resolution_status=TicketSLA.Status.BREACHED
            )
        ).values(
            "ticket__assigned_agent_id"
        ).annotate(
            total=Count("id")
        )

        breached_sla_stats_map = {
            item["ticket__assigned_agent_id"]: item["total"]
            for item in breached_sla_stats
        }

        # Combine all statistics for each agent
        agent_data = []

        for agent in agents:

            agent_id = agent["id"]

            stats = ticket_stats_map.get(agent_id, {})

            agent_data.append({
                "agent_id": agent_id,
                "username": agent["username"],
                "email": agent["email"],
                "total_tickets": stats.get("total", 0),
                "open_tickets": stats.get("open_tickets", 0),
                "in_progress_tickets": stats.get("in_progress_tickets", 0),
                "resolved_tickets": stats.get("resolved_tickets", 0),
                "closed_tickets": stats.get("closed_tickets", 0),
                "total_escalations": escalation_stats_map.get(agent_id, 0),
                "breached_slas": breached_sla_stats_map.get(agent_id, 0),
            })

        return Response({
            "total_agents": len(agents),
            "agents": agent_data,
        })


class SLAAnalyticsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user
        profile = getattr(user, "profile", None)

        if not profile:
            return Response(
                {"detail": "User profile not found."},
                status=403
            )

        # Agents can see SLAs for their assigned tickets
        if profile.role == UserProfile.Role.AGENT:
            slas = TicketSLA.objects.filter(
                ticket__assigned_agent=user
            )

        # Admins can see all SLAs
        elif profile.role == UserProfile.Role.ADMIN:
            slas = TicketSLA.objects.all()

        else:
            return Response(
                {"detail": "You do not have permission to access SLA analytics."},
                status=403
            )

        total_slas = slas.count()

        response_pending = slas.filter(
            response_status=TicketSLA.Status.PENDING
        ).count()

        response_met = slas.filter(
            response_status=TicketSLA.Status.MET
        ).count()

        response_breached = slas.filter(
            response_status=TicketSLA.Status.BREACHED
        ).count()

        resolution_pending = slas.filter(
            resolution_status=TicketSLA.Status.PENDING
        ).count()

        resolution_met = slas.filter(
            resolution_status=TicketSLA.Status.MET
        ).count()

        resolution_breached = slas.filter(
            resolution_status=TicketSLA.Status.BREACHED
        ).count()

        # Calculate response SLA compliance
        response_completed = response_met + response_breached

        response_compliance = (
            round((response_met / response_completed) * 100, 2)
            if response_completed > 0 else 0.0
        )

        # Calculate resolution SLA compliance
        resolution_completed = resolution_met + resolution_breached

        resolution_compliance = (
            round((resolution_met / resolution_completed) * 100, 2)
            if resolution_completed > 0 else 0.0
        )

        data = {
            "role": profile.role,
            "total_slas": total_slas,
            "response_sla": {
                "pending": response_pending,
                "met": response_met,
                "breached": response_breached,
                "compliance_percentage": response_compliance,
            },
            "resolution_sla": {
                "pending": resolution_pending,
                "met": resolution_met,
                "breached": resolution_breached,
                "compliance_percentage": resolution_compliance,
            },
        }

        return Response(data)


class TrendAnalyticsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user
        profile = getattr(user, "profile", None)

        if not profile:
            return Response(
                {"detail": "User profile not found."},
                status=403
            )

        # Only admins can access system-wide trends
        if profile.role != UserProfile.Role.ADMIN:
            return Response(
                {"detail": "You do not have permission to access trend analytics."},
                status=403
            )

        # Read the reporting period (default: 30 days)
        try:
            days = int(request.query_params.get("days", 30))

            if days not in [7, 30, 90]:
                raise ValueError

        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid days value. Choose 7, 30, or 90."},
                status=400
            )

        # Calculate reporting date range
        end_date = timezone.localdate()
        start_date = end_date - timedelta(days=days - 1)

        start_datetime = timezone.make_aware(
            timezone.datetime.combine(
                start_date,
                timezone.datetime.min.time()
            )
        )

        end_datetime = timezone.make_aware(
            timezone.datetime.combine(
                end_date + timedelta(days=1),
                timezone.datetime.min.time()
            )
        )

        # Get tickets and complaints within the date range
        tickets = Ticket.objects.filter(
            created_at__gte=start_datetime,
            created_at__lt=end_datetime
        )

        complaints = Complaint.objects.filter(
            created_at__gte=start_datetime,
            created_at__lt=end_datetime
        )

        # Initialize every date with zero
        ticket_trends = {}
        complaint_trends = {}

        for index in range(days):

            current_date = start_date + timedelta(days=index)
            date_string = current_date.isoformat()

            ticket_trends[date_string] = 0
            complaint_trends[date_string] = 0

        # Group tickets by date in Python
        ticket_dates = tickets.values_list(
            "created_at",
            flat=True
        )

        for created_at in ticket_dates:

            date_string = timezone.localtime(
                created_at
            ).date().isoformat()

            ticket_trends[date_string] += 1

        # Group complaints by date in Python
        complaint_dates = complaints.values_list(
            "created_at",
            flat=True
        )

        for created_at in complaint_dates:

            date_string = timezone.localtime(
                created_at
            ).date().isoformat()

            complaint_trends[date_string] += 1

        return Response({
            "role": profile.role,
            "period_days": days,
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "tickets_created": ticket_trends,
            "complaints_created": complaint_trends,
        })
