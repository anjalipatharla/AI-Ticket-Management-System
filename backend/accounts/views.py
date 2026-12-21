from rest_framework import serializers
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)
from .serializers import (
    AgentManagementSerializer,
    CustomerManagementSerializer,
    EmailOrUsernameTokenObtainPairSerializer,
    ForgotPasswordSerializer,
    GoogleLinkSerializer,
    GoogleLoginSerializer,
    LogoutSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
    UserProfileSerializer,
    UserRoleUpdateSerializer,
)
from .permissions import IsApplicationAdmin
from .models import UserProfile
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.views import APIView
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework import generics, status
from django.db import transaction
from django.shortcuts import get_object_or_404
import logging

logger = logging.getLogger(__name__)


class RegisterView(generics.GenericAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        profile = user.profile

        logger.info(
            "User registered successfully. user_id=%s role=%s",
            user.id,
            profile.role
        )

        return Response(
            {
                "message": "Registration successful.",
                "user": {
                    "id": user.pk,
                    "username": user.username,
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "email": user.email,
                    "role": profile.role,
                },
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = LogoutSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        result = serializer.save()
        logger.info(
            "User logged out successfully. user_id=%s",
            request.user.id
        )
        return Response(result, status=status.HTTP_200_OK)


class UserProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        return get_object_or_404(
            UserProfile.objects.select_related("user"),
            user=self.request.user,
        )


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        logger.info("Password reset request processed.")

        return Response(
            {
                "message": (
                    "If an account exists with this email, "
                    "password reset instructions will be sent."
                )
            },
            status=status.HTTP_200_OK,
        )


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        logger.info("Password reset completed successfully.")

        return Response(
            {"message": "Password has been reset successfully."},
            status=status.HTTP_200_OK,
        )


class GoogleLoginView(generics.GenericAPIView):
    serializer_class = GoogleLoginSerializer
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "google_login"

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        response_data = serializer.save()
        logger.info("Google login completed successfully.")
        return Response(response_data, status=status.HTTP_200_OK)


class GoogleLinkView(generics.GenericAPIView):
    serializer_class = GoogleLinkSerializer
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "google_link"

    def post(self, request):
        serializer = self.get_serializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        identity = serializer.save()
        logger.info(
            "Google account linked successfully. user_id=%s",
            request.user.id
        )

        return Response(
            {
                "message": "Google account linked successfully.",
                "email": identity.email,
            },
            status=status.HTTP_200_OK,
        )


class UserRoleUpdateView(APIView):
    permission_classes = [IsAuthenticated, IsApplicationAdmin]

    def patch(self, request, user_id):
        if set(request.data.keys()) != {"role"}:
            return Response(
                {"detail": "Submit only the role field."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            active_admins = list(
                UserProfile.objects.select_for_update()
                .filter(
                    role=UserProfile.Role.ADMIN,
                    user__is_active=True,
                )
                .order_by("pk")
            )

            profile = get_object_or_404(
                UserProfile.objects.select_for_update().select_related("user"),
                user_id=user_id,
            )

            serializer = UserRoleUpdateSerializer(
                profile,
                data=request.data,
                partial=True,
            )
            serializer.is_valid(raise_exception=True)

            new_role = serializer.validated_data["role"]

            if (
                profile.role == UserProfile.Role.ADMIN
                and new_role != UserProfile.Role.ADMIN
                and len(active_admins) <= 1
            ):
                return Response(
                    {
                        "detail": (
                            "The last active Application Admin "
                            "cannot be removed."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            old_role = profile.role
            profile = serializer.save()
            transaction.on_commit(
                lambda old=old_role, new=profile.role: logger.info(
                    "User role updated successfully. "
                    "target_user_id=%s old_role=%s new_role=%s admin_id=%s",
                    profile.user_id,
                    old,
                    new,
                    request.user.id
                )
            )

            return Response(
                {
                    "message": "User role updated successfully.",
                    "user_id": profile.user_id,
                    "username": profile.user.username,
                    "role": profile.role,
                },
                status=status.HTTP_200_OK,
            )


class LoginView(TokenObtainPairView):
    serializer_class = EmailOrUsernameTokenObtainPairSerializer
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"


class RefreshView(TokenRefreshView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "token_refresh"


class AdminAgentListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated, IsApplicationAdmin]
    serializer_class = AgentManagementSerializer

    def get_queryset(self):
        return (
            UserProfile.objects
            .filter(role=UserProfile.Role.AGENT)
            .select_related("user")
            .order_by("-created_at")
        )

    def perform_create(self, serializer):
        profile = serializer.save()

        logger.info(
            "Agent created successfully. agent_id=%s admin_id=%s",
            profile.user_id,
            self.request.user.id,
        )


class AdminAgentDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated, IsApplicationAdmin]
    serializer_class = AgentManagementSerializer
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        return (
            UserProfile.objects
            .filter(role=UserProfile.Role.AGENT)
            .select_related("user")
        )

    def perform_update(self, serializer):
        profile = serializer.save()

        logger.info(
            "Agent updated successfully. agent_id=%s admin_id=%s",
            profile.user_id,
            self.request.user.id,
        )


class AdminAgentStatusView(APIView):
    permission_classes = [IsAuthenticated, IsApplicationAdmin]

    @transaction.atomic
    def patch(self, request, user_id):
        if set(request.data.keys()) != {"is_active"}:
            return Response(
                {"detail": "Submit only the is_active field."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        status_serializer = serializers.Serializer(
            data=request.data
        )
        status_serializer.fields["is_active"] = serializers.BooleanField()
        status_serializer.is_valid(raise_exception=True)

        is_active = status_serializer.validated_data["is_active"]

        profile = get_object_or_404(
            UserProfile.objects.select_for_update().select_related("user"),
            user_id=user_id,
            role=UserProfile.Role.AGENT,
        )

        user = profile.user

        if user.is_active == is_active:
            return Response(
                {
                    "message": "Agent status is already up to date.",
                    "user_id": user.id,
                    "is_active": user.is_active,
                },
                status=status.HTTP_200_OK,
            )

        user.is_active = is_active
        user.save(update_fields=["is_active"])

        if not is_active:
            for outstanding_token in OutstandingToken.objects.filter(
                user=user
            ):
                BlacklistedToken.objects.get_or_create(
                    token=outstanding_token
                )

        logger.info(
            "Agent status changed. agent_id=%s is_active=%s admin_id=%s",
            user.id,
            is_active,
            request.user.id,
        )

        return Response(
            {
                "message": (
                    "Agent activated successfully."
                    if is_active
                    else "Agent deactivated successfully."
                ),
                "user_id": user.id,
                "is_active": user.is_active,
            },
            status=status.HTTP_200_OK,
        )


class AdminCustomerListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsApplicationAdmin]
    serializer_class = CustomerManagementSerializer

    def get_queryset(self):
        return UserProfile.objects.filter(
            role=UserProfile.Role.CUSTOMER
        ).select_related("user").order_by("-created_at")


class AdminCustomerDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated, IsApplicationAdmin]
    serializer_class = CustomerManagementSerializer
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        return UserProfile.objects.filter(
            role=UserProfile.Role.CUSTOMER
        ).select_related("user")


class AdminCustomerStatusView(APIView):
    permission_classes = [IsAuthenticated, IsApplicationAdmin]

    @transaction.atomic
    def patch(self, request, user_id):
        if set(request.data.keys()) != {"is_active"}:
            return Response(
                {"detail": "Submit only the is_active field."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        status_field = serializers.BooleanField()
        is_active = status_field.run_validation(
            request.data["is_active"]
        )

        profile = get_object_or_404(
            UserProfile.objects.select_for_update().select_related("user"),
            user_id=user_id,
            role=UserProfile.Role.CUSTOMER,
        )

        user = profile.user

        if user.is_active == is_active:
            return Response({
                "message": (
                    "Customer is already active."
                    if is_active
                    else "Customer is already inactive."
                ),
                "user_id": user.id,
                "is_active": user.is_active,
            })

        user.is_active = is_active
        user.save(update_fields=["is_active"])

        if not is_active:
            for outstanding_token in OutstandingToken.objects.filter(user=user):
                BlacklistedToken.objects.get_or_create(
                    token=outstanding_token
                )

        logger.info(
            "Customer status updated. customer_id=%s admin_id=%s is_active=%s",
            user.id,
            request.user.id,
            is_active,
        )

        return Response({
            "message": (
                "Customer activated successfully."
                if is_active
                else "Customer deactivated successfully."
            ),
            "user_id": user.id,
            "is_active": user.is_active,
        })
