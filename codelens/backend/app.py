"""Local development entry point. Public worker isolation comes in a later stage."""

from flask import Flask, jsonify, request
from werkzeug.exceptions import HTTPException

from api.routes import api
from api.ai_visualize import visualize


def create_app(test_config=None):
    app = Flask(__name__)
    # Preserve variable creation order so existing boxes stay in place on replay.
    app.json.sort_keys = False
    app.config.update(MAX_CONTENT_LENGTH=32 * 1024)
    if test_config:
        app.config.update(test_config)
    app.register_blueprint(api, url_prefix="/api")
    app.add_url_rule("/api/visualize",view_func=visualize,methods=["POST"])

    @app.get("/api/health")
    def health():
        return jsonify(status="ready")

    @app.after_request
    def allow_portfolio_origin(response):
        # The static portfolio frontend can call the API; the key stays here.
        if request.path.startswith("/api/"):
            response.vary.add("Origin")
            if request.headers.get("Origin") == "https://kadiekeslar.github.io":
                response.headers["Access-Control-Allow-Origin"] = "https://kadiekeslar.github.io"
                response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
                response.headers["Access-Control-Allow-Headers"] = "Content-Type"
        return response

    @app.errorhandler(HTTPException)
    def http_error(error):
        codes = {400: "INVALID_REQUEST", 413: "REQUEST_TOO_LARGE"}
        return jsonify(error={"code": codes.get(error.code, "HTTP_ERROR"),
                              "message": error.description}), error.code

    @app.errorhandler(Exception)
    def unexpected_error(error):
        app.logger.exception("Unexpected execution infrastructure failure")
        return jsonify(error={"code": "INTERNAL_ERROR", "message": "The server could not execute this request."}), 500

    return app
