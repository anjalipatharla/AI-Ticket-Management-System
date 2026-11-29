from unittest.mock import patch

from django.core import mail
from django.test import TestCase, override_settings

from ticket_Api.notifications import send_notification_email


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    DEFAULT_FROM_EMAIL="test@example.com",
)
class NotificationEmailTests(TestCase):

    def test_send_plain_text_email(self):
        result = send_notification_email(
            subject="Test Notification",
            message="This is a test email.",
            recipient_email="customer@example.com",
        )

        self.assertTrue(result)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(
            mail.outbox[0].to,
            ["customer@example.com"],
        )
        self.assertEqual(
            mail.outbox[0].subject,
            "Test Notification",
        )

    def test_send_html_email(self):
        result = send_notification_email(
            subject="HTML Notification",
            message="Plain text version",
            recipient_email="customer@example.com",
            html_message="<h1>Ticket Updated</h1>",
        )

        self.assertTrue(result)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(
            mail.outbox[0].alternatives[0][0],
            "<h1>Ticket Updated</h1>",
        )

    def test_automatic_html_generation(self):
        result = send_notification_email(
            subject="Automatic HTML Test",
            message="Hello customer,\nYour ticket has been updated.",
            recipient_email="customer@example.com",
        )

        self.assertTrue(result)
        self.assertEqual(len(mail.outbox), 1)

        email = mail.outbox[0]

        self.assertEqual(
            email.body,
            "Hello customer,\nYour ticket has been updated.",
        )

        self.assertEqual(len(email.alternatives), 1)

        html_content = email.alternatives[0][0]

        self.assertIn("AI Ticket Management System", html_content)
        self.assertIn("Hello customer", html_content)
        self.assertIn("Your ticket has been updated.", html_content)
        self.assertIn("<br>", html_content)

    def test_missing_recipient_email(self):
        result = send_notification_email(
            subject="Test",
            message="Test message",
            recipient_email="",
        )

        self.assertFalse(result)
        self.assertEqual(len(mail.outbox), 0)

    @patch(
        "ticket_Api.notifications.EmailMultiAlternatives.send",
        side_effect=Exception("Email backend unavailable"),
    )
    def test_email_backend_failure(self, mock_send):
        result = send_notification_email(
            subject="Failure Test",
            message="Testing email failure",
            recipient_email="customer@example.com",
        )

        self.assertFalse(result)
        mock_send.assert_called_once()
