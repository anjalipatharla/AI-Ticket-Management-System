
from django.utils import timezone
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase

from ticket_Api.models import (
    Complaint,
    Ticket,
    SLAPolicy,
    TicketSLA,
)

from accounts.models import UserProfile

User = get_user_model()


class DashboardAnalyticsTests(APITestCase):

    def create_user(self, username, role):
        user = User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password="StrongTest@12345"
        )

        user.profile.role = role
        user.profile.save(update_fields=["role", "updated_at"])

        return user

    def test_customer_dashboard_returns_only_own_statistics(self):

        customer = self.create_user(
            "dashboard_customer",
            UserProfile.Role.CUSTOMER
        )

        self.client.force_authenticate(user=customer)

        response = self.client.get(
            reverse("dashboard-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertEqual(response.data["role"], "CUSTOMER")
        self.assertEqual(response.data["total_tickets"], 0)
        self.assertEqual(response.data["total_complaints"], 0)
        self.assertEqual(response.data["pending_complaints"], 0)

    def test_agent_dashboard_returns_only_assigned_ticket_statistics(self):

        agent = self.create_user(
            "dashboard_agent",
            UserProfile.Role.AGENT
        )

        self.client.force_authenticate(user=agent)

        response = self.client.get(
            reverse("dashboard-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertEqual(response.data["role"], "AGENT")
        self.assertEqual(response.data["total_tickets"], 0)
        self.assertEqual(response.data["total_escalations"], 0)
        self.assertEqual(response.data["breached_slas"], 0)

        self.assertNotIn("total_complaints", response.data)

    def test_admin_dashboard_returns_complete_system_statistics(self):

        admin = self.create_user(
            "dashboard_admin",
            UserProfile.Role.ADMIN
        )

        self.client.force_authenticate(user=admin)

        response = self.client.get(
            reverse("dashboard-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertEqual(response.data["role"], "ADMIN")
        self.assertEqual(response.data["total_tickets"], 0)
        self.assertEqual(response.data["total_complaints"], 0)
        self.assertEqual(response.data["total_escalations"], 0)
        self.assertEqual(response.data["breached_slas"], 0)

    def test_unauthenticated_user_cannot_access_dashboard(self):

        response = self.client.get(
            reverse("dashboard-analytics")
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_customer_dashboard_excludes_other_customers_data(self):

        customer1 = self.create_user(
            "dashboard_customer1",
            UserProfile.Role.CUSTOMER
        )

        customer2 = self.create_user(
            "dashboard_customer2",
            UserProfile.Role.CUSTOMER
        )

        Complaint.objects.create(
            customer=customer1,
            subject="Customer 1 issue",
            description="First customer complaint",
            category="BILLING"
        )

        Complaint.objects.create(
            customer=customer2,
            subject="Customer 2 issue",
            description="Second customer complaint",
            category="TECHNICAL"
        )

        self.client.force_authenticate(user=customer1)

        response = self.client.get(
            reverse("dashboard-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_complaints"], 1)
        self.assertEqual(response.data["pending_complaints"], 1)

    def test_agent_dashboard_excludes_other_agents_tickets(self):

        agent1 = self.create_user(
            "dashboard_agent1",
            UserProfile.Role.AGENT
        )

        agent2 = self.create_user(
            "dashboard_agent2",
            UserProfile.Role.AGENT
        )

        customer1 = self.create_user(
            "agent_customer1",
            UserProfile.Role.CUSTOMER
        )

        customer2 = self.create_user(
            "agent_customer2",
            UserProfile.Role.CUSTOMER
        )

        complaint1 = Complaint.objects.create(
            customer=customer1,
            subject="First ticket",
            description="First issue",
            category="BILLING"
        )

        complaint2 = Complaint.objects.create(
            customer=customer2,
            subject="Second ticket",
            description="Second issue",
            category="TECHNICAL"
        )

        Ticket.objects.create(
            complaint=complaint1,
            customer=customer1,
            assigned_agent=agent1,
            subject=complaint1.subject,
            description=complaint1.description,
            category=complaint1.category
        )

        Ticket.objects.create(
            complaint=complaint2,
            customer=customer2,
            assigned_agent=agent2,
            subject=complaint2.subject,
            description=complaint2.description,
            category=complaint2.category
        )

        self.client.force_authenticate(user=agent1)

        response = self.client.get(
            reverse("dashboard-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_tickets"], 1)
        self.assertEqual(response.data["open_tickets"], 1)

    def test_admin_dashboard_includes_all_customers_complaints(self):

        admin = self.create_user(
            "dashboard_admin_all",
            UserProfile.Role.ADMIN
        )

        customer1 = self.create_user(
            "admin_customer1",
            UserProfile.Role.CUSTOMER
        )

        customer2 = self.create_user(
            "admin_customer2",
            UserProfile.Role.CUSTOMER
        )

        Complaint.objects.create(
            customer=customer1,
            subject="Billing issue",
            description="Payment issue",
            category="BILLING"
        )

        Complaint.objects.create(
            customer=customer2,
            subject="Technical issue",
            description="Login issue",
            category="TECHNICAL"
        )

        self.client.force_authenticate(user=admin)

        response = self.client.get(
            reverse("dashboard-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_complaints"], 2)
        self.assertEqual(response.data["pending_complaints"], 2)

    def test_admin_dashboard_counts_response_and_resolution_sla_breaches(self):

        admin = self.create_user(
            "dashboard_sla_admin",
            UserProfile.Role.ADMIN
        )

        agent = self.create_user(
            "dashboard_sla_agent",
            UserProfile.Role.AGENT
        )

        customer = self.create_user(
            "dashboard_sla_customer",
            UserProfile.Role.CUSTOMER
        )

        policy, created = SLAPolicy.objects.get_or_create(
            priority=Ticket.Priority.MEDIUM,
            defaults={
                "response_time_minutes": 30,
                "resolution_time_minutes": 60,
                "is_active": True
            }
        )

        tickets = []

        for number in range(3):
            complaint = Complaint.objects.create(
                customer=customer,
                subject=f"SLA test ticket {number}",
                description="Testing SLA breach calculation",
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

            tickets.append(ticket)

        now = timezone.now()

        # Ticket 1: response SLA breached
        TicketSLA.objects.create(
            ticket=tickets[0],
            policy=policy,
            response_target_minutes=30,
            resolution_target_minutes=60,
            response_deadline=now + timedelta(minutes=30),
            resolution_deadline=now + timedelta(minutes=60),
            response_status=TicketSLA.Status.BREACHED
        )

        # Ticket 2: resolution SLA breached
        TicketSLA.objects.create(
            ticket=tickets[1],
            policy=policy,
            response_target_minutes=30,
            resolution_target_minutes=60,
            response_deadline=now + timedelta(minutes=30),
            resolution_deadline=now + timedelta(minutes=60),
            resolution_status=TicketSLA.Status.BREACHED
        )

        # Ticket 3: both SLA targets breached
        TicketSLA.objects.create(
            ticket=tickets[2],
            policy=policy,
            response_target_minutes=30,
            resolution_target_minutes=60,
            response_deadline=now + timedelta(minutes=30),
            resolution_deadline=now + timedelta(minutes=60),
            response_status=TicketSLA.Status.BREACHED,
            resolution_status=TicketSLA.Status.BREACHED
        )

        self.client.force_authenticate(user=admin)

        response = self.client.get(
            reverse("dashboard-analytics")
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["breached_slas"], 3)
