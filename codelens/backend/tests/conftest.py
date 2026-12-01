import pytest

from app import create_app


def pytest_addoption(parser):
    parser.addoption("--run-student", action="store_true", help="Run incomplete learner acceptance tests too")


def pytest_collection_modifyitems(config, items):
    if not config.getoption("--run-student"):
        for item in items:
            if "student" in item.keywords:
                item.add_marker(pytest.mark.skip(reason="Learner implementation pending; enable with --run-student"))


@pytest.fixture()
def client():
    return create_app({"TESTING": True}).test_client()
