from datetime import timedelta

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import UserProfile
from ticket_Api.models import Complaint, Ticket

User = get_user_model()


class TrendAnalyticsTests(APITestCase):

    def create_user(self, username, role):
        user = User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password="StrongTest@12345"
        )
        user.profile.role = role
        user.profile.save(update_fields=["role", "updated_at"])
        return user

    def create_complaint(self, customer, created_at):
        complaint = Complaint.objects.create(
            customer=customer,
            subject="Trend test complaint",
            description="Testing trend analytics",
            category="BILLING"
        )

        Complaint.objects.filter(pk=complaint.pk).update(
            created_at=created_at
        )

        complaint.refresh_from_db()
        return complaint

    def create_ticket(self, customer, agent, complaint, created_at):
        ticket = Ticket.objects.create(
            complaint=complaint,
            customer=customer,
            assigned_agent=agent,
            subject=complaint.subject,
            description=complaint.description,
            category="BILLING",
            priority=Ticket.Priority.MEDIUM
        )

        Ticket.objects.filter(pk=ticket.pk).update(
            created_at=created_at
        )

        ticket.refresh_from_db()
        return ticket

    def test_admin_can_view_trends_for_default_30_days(self):
        admin = self.create_user(
            "trend_admin", UserProfile.Role.ADMIN
        )
        agent = self.create_user(
            "trend_agent", UserProfile.Role.AGENT
        )
        customer = self.create_user(
            "trend_customer", UserProfile.Role.CUSTOMER
        )

        today = timezone.localdate()
        yesterday = today - timedelta(days=1)

        today_datetime = timezone.make_aware(
            timezone.datetime.combine(
                today, timezone.datetime.min.time()
            )
        )

        yesterday_datetime = today_datetime - timedelta(days=1)

        complaint1 = self.create_complaint(
            customer, today_datetime
        )
        complaint2 = self.create_complaint(
            customer, yesterday_datetime
        )

        self.create_ticket(
            customer, agent, complaint1, today_datetime
        )
        self.create_ticket(
            customer, agent, complaint2, yesterday_datetime
        )

        self.client.force_authenticate(user=admin)

        response = self.client.get(reverse("trend-analytics"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["period_days"], 30)
        self.assertEqual(response.data["tickets_created"][
            today.isoformat()
        ], 1)
        self.assertEqual(response.data["complaints_created"][
            yesterday.isoformat()
        ], 1)
        self.assertEqual(len(response.data["tickets_created"]), 30)
        self.assertEqual(len(response.data["complaints_created"]), 30)

    def test_admin_can_select_7_day_period(self):
        admin = self.create_user(
            "trend_admin2", UserProfile.Role.ADMIN
        )

        self.client.force_authenticate(user=admin)

        response = self.client.get(
            reverse("trend-analytics"),
            {"days": 7}
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["period_days"], 7)
        self.assertEqual(len(response.data["tickets_created"]), 7)

    def test_admin_can_select_90_day_period(self):
        admin = self.create_user(
            "trend_admin3", UserProfile.Role.ADMIN
        )

        self.client.force_authenticate(user=admin)

        response = self.client.get(
            reverse("trend-analytics"),
            {"days": 90}
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["period_days"], 90)
        self.assertEqual(len(response.data["complaints_created"]), 90)

    def test_invalid_days_value_returns_400(self):
        admin = self.create_user(
            "trend_admin4", UserProfile.Role.ADMIN
        )

        self.client.force_authenticate(user=admin)

        for invalid_value in ["abc", "0", "15", "-7"]:
            response = self.client.get(
                reverse("trend-analytics"),
                {"days": invalid_value}
            )

            self.assertEqual(
                response.status_code,
                status.HTTP_400_BAD_REQUEST
            )

    def test_agent_cannot_view_trends(self):
        agent = self.create_user(
            "trend_agent2", UserProfile.Role.AGENT
        )

        self.client.force_authenticate(user=agent)

        response = self.client.get(reverse("trend-analytics"))

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_customer_cannot_view_trends(self):
        customer = self.create_user(
            "trend_customer2", UserProfile.Role.CUSTOMER
        )

        self.client.force_authenticate(user=customer)

        response = self.client.get(reverse("trend-analytics"))

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_user_cannot_view_trends(self):
        response = self.client.get(reverse("trend-analytics"))

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )
