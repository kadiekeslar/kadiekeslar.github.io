import pytest

from app import create_app


def pytest_addoption(parser):
    parser.addoption("--run-student", action="store_true", help="Legacy flag: all learner checks now run by default")


@pytest.fixture()
def client():
    return create_app({"TESTING": True}).test_client()
