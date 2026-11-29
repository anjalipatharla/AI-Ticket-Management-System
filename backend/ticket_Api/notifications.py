import logging

from django.conf import settings
from django.core.mail import EmailMultiAlternatives

logger = logging.getLogger(__name__)


def build_notification_html(message):
    """
    Convert a plain-text notification message into a simple HTML email.
    """

    formatted_message = message.replace("&", "&amp;")
    formatted_message = formatted_message.replace("<", "&lt;")
    formatted_message = formatted_message.replace(">", "&gt;")
    formatted_message = formatted_message.replace('"', "&quot;")

    formatted_message = formatted_message.replace("\n", "<br>")

    return f"""
    <!DOCTYPE html>
    <html>
    <body style="margin: 0; padding: 25px; background-color: #f4f4f7;
                 font-family: Arial, sans-serif;">

        <div style="max-width: 600px; margin: auto; background: #ffffff;
                    padding: 30px; border-radius: 10px;">

            <h2 style="color: #333333;">
                AI Ticket Management System
            </h2>

            <hr style="border: 0; border-top: 1px solid #eeeeee;">

            <p style="color: #444444; line-height: 1.7;">
                {formatted_message}
            </p>

            <hr style="border: 0; border-top: 1px solid #eeeeee;">

            <p style="color: #888888; font-size: 12px;">
                This is an automated notification.
                Please do not reply directly to this email.
            </p>

        </div>

    </body>
    </html>
    """


def send_notification_email(subject, message, recipient_email, html_message=None):
    """
    Send an email notification to a recipient.
    """

    if not recipient_email:
        logger.warning(
            "Email notification skipped: recipient email is missing.")
        return False

    try:
        email = EmailMultiAlternatives(
            subject=subject,
            body=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[recipient_email],
        )

        email.attach_alternative(
            html_message or build_notification_html(message),
            "text/html"
        )

        email.send(fail_silently=False)

        return True

    except Exception:
        logger.exception("Failed to send notification email.")
        return False
