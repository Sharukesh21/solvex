"""
Analytics API tests.
"""
import pytest
from unittest.mock import patch, MagicMock


def test_analytics_unauthorized(client):
    """Analytics endpoint requires authentication."""
    response = client.get("/api/analytics/")
    assert response.status_code == 401


def test_analytics_returns_data(client, auth_headers):
    """Analytics endpoint returns correct structure for authenticated user."""
    with patch("backend.services.analytics_service.AnalyticsService.get_user_analytics") as mock_analytics:
        mock_analytics.return_value = {
            "focus_score": 75,
            "predicted_score": 80,
            "weak_topics": ["Gravitation"],
            "total_study_minutes": 120,
        }
        response = client.get("/api/analytics/", headers=auth_headers)
    
    assert response.status_code == 200
    data = response.json()
    assert "focus_score" in data
    assert "predicted_score" in data
    assert "weak_topics" in data
    assert "total_study_minutes" in data
    assert isinstance(data["weak_topics"], list)
