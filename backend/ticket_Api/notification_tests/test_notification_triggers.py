from unittest.mock import patch

from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase
from ticket_Api.models import Complaint
from ticket_Api.models import Ticket
from ticket_Api.models import Complaint, Ticket


from accounts.models import UserProfile


class NotificationTriggerTests(APITestCase):

    def create_user(self, username, role):
        user = User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password="StrongTest@12345"
        )

        user.profile.role = role
        user.profile.save(update_fields=["role", "updated_at"])

        return user

    @patch("ticket_Api.views.send_notification_email")
    def test_complaint_conversion_triggers_email(self, mock_email):
        customer = self.create_user(
            "conversion_customer",
            UserProfile.Role.CUSTOMER
        )

        agent = self.create_user(
            "conversion_agent",
            UserProfile.Role.AGENT
        )

        self.client.force_authenticate(user=customer)

        complaint_response = self.client.post(
            "/api/complaints/",
            {
                "subject": "Payment issue",
                "description": "Payment was deducted but order was not confirmed.",
                "category": "BILLING"
            },
            format="json"
        )

        self.assertEqual(
            complaint_response.status_code,
            status.HTTP_201_CREATED
        )
        complaint_id = complaint_response.data["complaint"]["id"]
        mock_email.reset_mock()

        self.client.force_authenticate(user=agent)

        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.post(
                f"/api/complaints/{complaint_id}/convert/",
                {},
                format="json"
            )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        mock_email.assert_called_once()

        self.assertEqual(
            mock_email.call_args.kwargs["recipient_email"],
            customer.email
        )

    @patch("ticket_Api.views.send_notification_email")
    def test_customer_complaint_triggers_email(self, mock_email):
        customer = self.create_user(
            "notification_customer",
            UserProfile.Role.CUSTOMER
        )

        self.client.force_authenticate(user=customer)

        # Replace the original POST section with this
        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.post(
                "/api/complaints/",
                {
                    "subject": "Payment problem",
                    "description": "Payment was deducted but order not confirmed.",
                    "category": "BILLING"
                },
                format="json"
            )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        mock_email.assert_called_once()

        self.assertEqual(
            mock_email.call_args.kwargs["recipient_email"],
            customer.email
        )

    @patch("ticket_Api.views.send_notification_email")
    def test_ticket_reassignment_triggers_emails(self, mock_email):
        customer = self.create_user(
            "assignment_customer",
            UserProfile.Role.CUSTOMER
        )

        old_agent = self.create_user(
            "assignment_old_agent",
            UserProfile.Role.AGENT
        )

        new_agent = self.create_user(
            "assignment_new_agent",
            UserProfile.Role.AGENT
        )

        admin = self.create_user(
            "assignment_admin",
            UserProfile.Role.ADMIN
        )

        complaint = Complaint.objects.create(
            customer=customer,
            subject="Payment issue",
            description="Payment was deducted but order was not confirmed.",
            category="BILLING"
        )
        ticket = Ticket.objects.create(
            complaint=complaint,
            customer=customer,
            assigned_agent=old_agent,
            subject=complaint.subject,
            description=complaint.description,
            category="BILLING"
        )

        self.client.force_authenticate(user=admin)

        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.patch(
                f"/api/tickets/{ticket.id}/assign/",
                {"agent_id": new_agent.id},
                format="json"
            )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_email.call_count, 3)

        recipients = {
            call.kwargs["recipient_email"]
            for call in mock_email.call_args_list
        }

        self.assertEqual(
            recipients,
            {
                customer.email,
                new_agent.email,
                old_agent.email
            }
        )

    @patch("ticket_Api.views.send_notification_email")
    def test_ticket_status_change_triggers_email(self, mock_email):
        customer = self.create_user(
            "status_customer",
            UserProfile.Role.CUSTOMER
        )

        agent = self.create_user(
            "status_agent",
            UserProfile.Role.AGENT
        )

        complaint = Complaint.objects.create(
            customer=customer,
            subject="Payment issue",
            description="Payment was deducted but order was not confirmed.",
            category="BILLING"
        )

        ticket = Ticket.objects.create(
            complaint=complaint,
            customer=customer,
            assigned_agent=agent,
            subject=complaint.subject,
            description=complaint.description,
            category="BILLING"
        )

        self.client.force_authenticate(user=agent)

        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.patch(
                f"/api/tickets/{ticket.id}/update/",
                {"status": "IN_PROGRESS"},
                format="json"
            )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        mock_email.assert_called_once()

        self.assertEqual(
            mock_email.call_args.kwargs["recipient_email"],
            customer.email
        )

        @patch("ticket_Api.views.send_notification_email")
        def test_assigned_agent_reply_triggers_email(self, mock_email):
            customer = self.create_user(
                "reply_customer",
                UserProfile.Role.CUSTOMER
            )

            agent = self.create_user(
                "reply_agent",
                UserProfile.Role.AGENT
            )

            complaint = Complaint.objects.create(
                customer=customer,
                subject="Payment issue",
                description="Payment was deducted but order was not confirmed.",
                category="BILLING"
            )

            ticket = Ticket.objects.create(
                complaint=complaint,
                customer=customer,
                assigned_agent=agent,
                subject=complaint.subject,
                description=complaint.description,
                category="BILLING"
            )

            self.client.force_authenticate(user=agent)

            with self.captureOnCommitCallbacks(execute=True):
                response = self.client.post(
                    f"/api/tickets/{ticket.id}/messages/",
                    {
                        "message": "We are investigating your payment issue."
                    },
                    format="json"
                )

            self.assertEqual(
                response.status_code,
                status.HTTP_201_CREATED
            )

            mock_email.assert_called_once()

            self.assertEqual(
                mock_email.call_args.kwargs["recipient_email"],
                customer.email
            )
