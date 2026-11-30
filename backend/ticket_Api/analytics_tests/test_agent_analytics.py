from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import UserProfile
from ticket_Api.models import Complaint, Ticket

User = get_user_model()


class AgentAnalyticsTests(APITestCase):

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
        ticket_status=Ticket.Status.OPEN
    ):
        complaint = Complaint.objects.create(
            customer=customer,
            subject="Test ticket",
            description="Testing agent analytics",
            category="BILLING"
        )

        return Ticket.objects.create(
            complaint=complaint,
            customer=customer,
            assigned_agent=agent,
            subject=complaint.subject,
            description=complaint.description,
            category="BILLING",
            priority=Ticket.Priority.MEDIUM,
            status=ticket_status
        )

    def test_admin_can_view_agent_analytics(self):
        admin = self.create_user("admin1", UserProfile.Role.ADMIN)
        agent1 = self.create_user("agent1", UserProfile.Role.AGENT)
        agent2 = self.create_user("agent2", UserProfile.Role.AGENT)
        customer = self.create_user("customer1", UserProfile.Role.CUSTOMER)

        self.create_ticket(
            customer, agent1, Ticket.Status.OPEN
        )
        self.create_ticket(
            customer, agent1, Ticket.Status.RESOLVED
        )

        self.client.force_authenticate(user=admin)

        response = self.client.get(
            reverse("agent-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_agents"], 2)

        agent1_data = next(
            item for item in response.data["agents"]
            if item["agent_id"] == agent1.id
        )

        agent2_data = next(
            item for item in response.data["agents"]
            if item["agent_id"] == agent2.id
        )

        self.assertEqual(agent1_data["total_tickets"], 2)
        self.assertEqual(agent1_data["open_tickets"], 1)
        self.assertEqual(agent1_data["resolved_tickets"], 1)

        self.assertEqual(agent2_data["total_tickets"], 0)

    def test_agent_cannot_view_agent_analytics(self):
        agent = self.create_user("agent3", UserProfile.Role.AGENT)

        self.client.force_authenticate(user=agent)

        response = self.client.get(
            reverse("agent-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_customer_cannot_view_agent_analytics(self):
        customer = self.create_user(
            "customer2", UserProfile.Role.CUSTOMER
        )

        self.client.force_authenticate(user=customer)

        response = self.client.get(
            reverse("agent-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_user_cannot_view_agent_analytics(self):
        response = self.client.get(
            reverse("agent-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
