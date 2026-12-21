from django.urls import path
from .views import (
    ForgotPasswordView,
    GoogleLinkView,
    GoogleLoginView,
    LoginView,
    LogoutView,
    RefreshView,
    RegisterView,
    ResetPasswordView,
    UserProfileView,
    UserRoleUpdateView,
    AdminAgentListCreateView,
    AdminAgentDetailView,
    AdminAgentStatusView,
    AdminCustomerListView,
    AdminCustomerDetailView,
    AdminCustomerStatusView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", RefreshView.as_view(), name="token_refresh"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("profile/", UserProfileView.as_view(), name="profile"),
    path("login/", LoginView.as_view(), name="login"),
    path("refresh/", RefreshView.as_view(), name="token_refresh"),
    path("forgot-password/", ForgotPasswordView.as_view(), name="forgot_password"),
    path("reset-password/", ResetPasswordView.as_view(), name="reset_password"),
    path("google/", GoogleLoginView.as_view(), name="google_login"),
    path("google/link/", GoogleLinkView.as_view(), name="google_link"),
    path(
        "users/<int:user_id>/role/",
        UserRoleUpdateView.as_view(),
        name="user-role-update",
    ),
    path(
        "admin/agents/",
        AdminAgentListCreateView.as_view(),
        name="admin-agent-list-create",
    ),
    path(
        "admin/agents/<int:pk>/",
        AdminAgentDetailView.as_view(),
        name="admin-agent-detail",
    ),
    path(
        "admin/agents/<int:user_id>/status/",
        AdminAgentStatusView.as_view(),
        name="admin-agent-status",
    ),
    path(
        "admin/customers/",
        AdminCustomerListView.as_view(),
        name="admin-customer-list",
    ),
    path(
        "admin/customers/<int:pk>/",
        AdminCustomerDetailView.as_view(),
        name="admin-customer-detail",
    ),
    path(
        "admin/customers/<int:user_id>/status/",
        AdminCustomerStatusView.as_view(),
        name="admin-customer-status",
    ),

]
