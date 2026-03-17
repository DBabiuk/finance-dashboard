from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


class RegisterAPITest(APITestCase):
    url = '/api/auth/register/'

    def test_register_success_returns_tokens_and_user(self):
        data = {'email': 'user@example.com', 'username': 'user1', 'password': 'pass1234', 'password2': 'pass1234'}
        response = self.client.post(self.url, data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertEqual(response.data['user']['email'], 'user@example.com')

    def test_register_duplicate_email_returns_400(self):
        User.objects.create_user(username='existing', email='dupe@example.com', password='pass1234')
        data = {'email': 'dupe@example.com', 'username': 'new', 'password': 'pass1234', 'password2': 'pass1234'}
        response = self.client.post(self.url, data)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_password_mismatch_returns_400(self):
        data = {'email': 'new@example.com', 'username': 'new', 'password': 'pass1234', 'password2': 'wrong'}
        response = self.client.post(self.url, data)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_short_password_returns_400(self):
        data = {'email': 'short@example.com', 'username': 'short', 'password': '123', 'password2': '123'}
        response = self.client.post(self.url, data)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class LoginAPITest(APITestCase):
    url = '/api/auth/login/'

    def setUp(self):
        self.user = User.objects.create_user(
            username='loginuser', email='login@example.com', password='secret123'
        )

    def test_login_success_returns_tokens(self):
        response = self.client.post(self.url, {'email': 'login@example.com', 'password': 'secret123'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_login_wrong_password_returns_401(self):
        response = self.client.post(self.url, {'email': 'login@example.com', 'password': 'wrong'})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_login_unknown_email_returns_401(self):
        response = self.client.post(self.url, {'email': 'nobody@example.com', 'password': 'secret123'})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class MeAPITest(APITestCase):
    url = '/api/auth/me/'

    def setUp(self):
        self.user = User.objects.create_user(
            username='meuser', email='me@example.com', password='pass1234'
        )
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh.access_token}')

    def test_me_authenticated_returns_user(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['email'], 'me@example.com')

    def test_me_unauthenticated_returns_401(self):
        self.client.credentials()
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
