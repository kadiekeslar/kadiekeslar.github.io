"""Production entry point: static frontend and bounded interpreter API."""
from pathlib import Path
import multiprocessing as mp
from threading import BoundedSemaphore
from flask import jsonify, request, send_from_directory
from app import create_app
from engine.languages import execute, LanguageChoiceRequired

app = create_app()
dist = Path(__file__).resolve().parent.parent / "frontend" / "dist"
slots = BoundedSemaphore(1)

def worker(conn, source, language):
    try:
        conn.send(("ok", execute(source, language)))
    except LanguageChoiceRequired as exc:
        conn.send(("choice", exc.languages))
    except Exception:
        conn.send(("error", None))
    finally:
        conn.close()

@app.get("/")
def index():
    return send_from_directory(dist, "index.html")

@app.get("/assets/<path:name>")
def assets(name):
    return send_from_directory(dist / "assets", name)

def isolated_execute():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or not isinstance(payload.get("source"), str):
        return jsonify(error={"code":"INVALID_REQUEST","message":"Send a source string."}),400
    language = payload.get("language","auto")
    if not isinstance(language,str) or language not in ("auto","python","c","cpp","sml"):
        return jsonify(error={"code":"INVALID_LANGUAGE","message":"Unsupported language."}),400
    if not slots.acquire(blocking=False):
        return jsonify(error={"code":"BUSY","message":"Another execution is running. Try again."}),429
    process = None
    parent = child = None
    try:
        ctx = mp.get_context("spawn")
        parent, child = ctx.Pipe(duplex=False)
        process = ctx.Process(target=worker,args=(child,payload["source"],language),daemon=True)
        process.start()
        child.close()
        if not parent.poll(5):
            return jsonify(error={"code":"EXECUTION_LIMIT","message":"Execution exceeded its time limit."}),408
        try:
            status, data = parent.recv()
        except EOFError:
            status,data = "error",None
        if status == "ok":
            return jsonify(data)
        if status == "choice":
            return jsonify(error={"code":"AMBIGUOUS_LANGUAGE","message":"This syntax fits more than one language.","languages":data}),409
        return jsonify(error={"code":"INTERNAL_ERROR","message":"Execution failed safely."}),500
    finally:
        if parent is not None: parent.close()
        if child is not None: child.close()
        if process is not None and process.pid is not None:
            if process.is_alive(): process.kill()
            process.join()
        slots.release()

app.view_functions["api.execute_code"] = isolated_execute
