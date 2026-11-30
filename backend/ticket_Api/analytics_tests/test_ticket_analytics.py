from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import UserProfile

from ticket_Api.models import Complaint, Ticket

User = get_user_model()


class TicketAnalyticsTests(APITestCase):

    def create_user(self, username, role):
        user = User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password="StrongTest@12345"
        )

        user.profile.role = role
        user.profile.save(update_fields=["role", "updated_at"])

        return user

    def create_ticket(
        self,
        customer,
        agent,
        category="BILLING",
        priority=Ticket.Priority.MEDIUM,
        ticket_status=Ticket.Status.OPEN
    ):
        complaint = Complaint.objects.create(
            customer=customer,
            subject="Test ticket",
            description="Testing ticket analytics",
            category=category
        )

        return Ticket.objects.create(
            complaint=complaint,
            customer=customer,
            assigned_agent=agent,
            subject=complaint.subject,
            description=complaint.description,
            category=category,
            priority=priority,
            status=ticket_status
        )

    def test_admin_can_view_all_ticket_analytics(self):

        admin = self.create_user(
            "ticket_analytics_admin",
            UserProfile.Role.ADMIN
        )

        customer = self.create_user(
            "ticket_analytics_customer",
            UserProfile.Role.CUSTOMER
        )

        agent = self.create_user(
            "ticket_analytics_agent",
            UserProfile.Role.AGENT
        )

        self.create_ticket(
            customer,
            agent,
            category="BILLING",
            priority=Ticket.Priority.HIGH,
            ticket_status=Ticket.Status.OPEN
        )

        self.create_ticket(
            customer,
            agent,
            category="TECHNICAL",
            priority=Ticket.Priority.MEDIUM,
            ticket_status=Ticket.Status.IN_PROGRESS
        )

        self.create_ticket(
            customer,
            agent,
            category="BILLING",
            priority=Ticket.Priority.CRITICAL,
            ticket_status=Ticket.Status.RESOLVED
        )

        self.client.force_authenticate(user=admin)

        response = self.client.get(
            reverse("ticket-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertEqual(response.data["role"], "ADMIN")
        self.assertEqual(response.data["total_tickets"], 3)

        self.assertEqual(
            response.data["tickets_by_status"]["OPEN"], 1
        )

        self.assertEqual(
            response.data["tickets_by_status"]["IN_PROGRESS"], 1
        )

        self.assertEqual(
            response.data["tickets_by_status"]["RESOLVED"], 1
        )

        self.assertEqual(
            response.data["tickets_by_priority"]["HIGH"], 1
        )

        self.assertEqual(
            response.data["tickets_by_priority"]["MEDIUM"], 1
        )

        self.assertEqual(
            response.data["tickets_by_priority"]["CRITICAL"], 1
        )

        self.assertEqual(
            response.data["tickets_by_category"]["BILLING"], 2
        )

        self.assertEqual(
            response.data["tickets_by_category"]["TECHNICAL"], 1
        )

    def test_agent_can_view_only_assigned_ticket_analytics(self):

        agent1 = self.create_user(
            "ticket_analytics_agent1",
            UserProfile.Role.AGENT
        )

        agent2 = self.create_user(
            "ticket_analytics_agent2",
            UserProfile.Role.AGENT
        )

        customer1 = self.create_user(
            "ticket_analytics_customer1",
            UserProfile.Role.CUSTOMER
        )

        customer2 = self.create_user(
            "ticket_analytics_customer2",
            UserProfile.Role.CUSTOMER
        )

        # Ticket assigned to agent 1
        self.create_ticket(
            customer1,
            agent1,
            category="BILLING",
            priority=Ticket.Priority.HIGH,
            ticket_status=Ticket.Status.OPEN
        )

        # Ticket assigned to agent 2
        self.create_ticket(
            customer2,
            agent2,
            category="TECHNICAL",
            priority=Ticket.Priority.CRITICAL,
            ticket_status=Ticket.Status.RESOLVED
        )

        self.client.force_authenticate(user=agent1)

        response = self.client.get(
            reverse("ticket-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertEqual(response.data["role"], "AGENT")
        self.assertEqual(response.data["total_tickets"], 1)

        self.assertEqual(
            response.data["tickets_by_status"]["OPEN"], 1
        )

        self.assertEqual(
            response.data["tickets_by_priority"]["HIGH"], 1
        )

        self.assertEqual(
            response.data["tickets_by_category"]["BILLING"], 1
        )

        self.assertNotIn(
            "TECHNICAL",
            response.data["tickets_by_category"]
        )

    def test_customer_cannot_access_ticket_analytics(self):

        customer = self.create_user(
            "ticket_analytics_restricted_customer",
            UserProfile.Role.CUSTOMER
        )

        self.client.force_authenticate(user=customer)

        response = self.client.get(
            reverse("ticket-analytics")
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

        self.assertEqual(
            response.data["detail"],
            "You do not have permission to access ticket analytics."
        )

    def test_unauthenticated_user_cannot_access_ticket_analytics(self):

        response = self.client.get(
            reverse("ticket-analytics")
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )
