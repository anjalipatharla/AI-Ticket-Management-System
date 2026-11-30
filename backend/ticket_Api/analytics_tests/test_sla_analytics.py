from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import UserProfile
from ticket_Api.models import (
    Complaint,
    Ticket,
    SLAPolicy,
    TicketSLA,
)

User = get_user_model()


class SLAAnalyticsTests(APITestCase):

    def create_user(self, username, role):
        user = User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password="StrongTest@12345"
        )
        user.profile.role = role
        user.profile.save(update_fields=["role", "updated_at"])
        return user

    def create_sla(self, customer, agent, response_status, resolution_status):
        complaint = Complaint.objects.create(
            customer=customer,
            subject="Test SLA",
            description="Testing SLA analytics",
            category="BILLING"
        )

        ticket = Ticket.objects.create(
            complaint=complaint,
            customer=customer,
            assigned_agent=agent,
            subject=complaint.subject,
            description=complaint.description,
            category="BILLING",
            priority=Ticket.Priority.MEDIUM
        )

        policy, _ = SLAPolicy.objects.get_or_create(
            priority=Ticket.Priority.MEDIUM,
            defaults={
                "response_time_minutes": 60,
                "resolution_time_minutes": 240,
                "is_active": True,
            }
        )

        return TicketSLA.objects.create(
            ticket=ticket,
            policy=policy,
            response_target_minutes=60,
            resolution_target_minutes=240,
            response_deadline=ticket.created_at,
            resolution_deadline=ticket.created_at,
            response_status=response_status,
            resolution_status=resolution_status,
        )

    def test_admin_can_view_sla_analytics(self):
        admin = self.create_user("sla_admin", UserProfile.Role.ADMIN)
        agent = self.create_user("sla_agent", UserProfile.Role.AGENT)
        customer = self.create_user("sla_customer", UserProfile.Role.CUSTOMER)

        self.create_sla(
            customer, agent,
            TicketSLA.Status.MET,
            TicketSLA.Status.MET
        )

        self.create_sla(
            customer, agent,
            TicketSLA.Status.BREACHED,
            TicketSLA.Status.PENDING
        )

        self.create_sla(
            customer, agent,
            TicketSLA.Status.BREACHED,
            TicketSLA.Status.BREACHED
        )

        self.client.force_authenticate(user=admin)

        response = self.client.get(reverse("sla-analytics"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_slas"], 3)

        response_sla = response.data["response_sla"]
        self.assertEqual(response_sla["pending"], 0)
        self.assertEqual(response_sla["met"], 1)
        self.assertEqual(response_sla["breached"], 2)
        self.assertEqual(response_sla["compliance_percentage"], 33.33)

        resolution_sla = response.data["resolution_sla"]
        self.assertEqual(resolution_sla["pending"], 1)
        self.assertEqual(resolution_sla["met"], 1)
        self.assertEqual(resolution_sla["breached"], 1)
        self.assertEqual(resolution_sla["compliance_percentage"], 50.0)

    def test_agent_can_view_only_assigned_ticket_slas(self):
        agent1 = self.create_user("sla_agent1", UserProfile.Role.AGENT)
        agent2 = self.create_user("sla_agent2", UserProfile.Role.AGENT)
        customer = self.create_user("sla_customer2", UserProfile.Role.CUSTOMER)

        self.create_sla(
            customer, agent1,
            TicketSLA.Status.MET,
            TicketSLA.Status.MET
        )

        self.create_sla(
            customer, agent2,
            TicketSLA.Status.BREACHED,
            TicketSLA.Status.BREACHED
        )

        self.client.force_authenticate(user=agent1)

        response = self.client.get(reverse("sla-analytics"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_slas"], 1)
        self.assertEqual(response.data["response_sla"]["met"], 1)
        self.assertEqual(response.data["response_sla"]["breached"], 0)

    def test_customer_cannot_view_sla_analytics(self):
        customer = self.create_user(
            "sla_customer3", UserProfile.Role.CUSTOMER
        )

        self.client.force_authenticate(user=customer)

        response = self.client.get(reverse("sla-analytics"))

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_user_cannot_view_sla_analytics(self):
        response = self.client.get(reverse("sla-analytics"))

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_zero_completed_slas_return_zero_compliance(self):
        admin = self.create_user("sla_admin2", UserProfile.Role.ADMIN)
        agent = self.create_user("sla_agent3", UserProfile.Role.AGENT)
        customer = self.create_user("sla_customer4", UserProfile.Role.CUSTOMER)

        self.create_sla(
            customer, agent,
            TicketSLA.Status.PENDING,
            TicketSLA.Status.PENDING
        )

        self.client.force_authenticate(user=admin)

        response = self.client.get(reverse("sla-analytics"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["response_sla"]["compliance_percentage"], 0.0
        )
        self.assertEqual(
            response.data["resolution_sla"]["compliance_percentage"], 0.0
        )
