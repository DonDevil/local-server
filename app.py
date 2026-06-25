from flask import Flask
from waitress import serve

from server.config import load_config
from server.routes.main import main_bp
from server.routes.files import files_bp
from server.routes.auth import auth_bp
from server.routes.users import users_bp
from server.database.database import init_database
from server.services.storage_service import StorageService
from server.services.user_service import UserService

# Load configuration
config = load_config()

# Create Flask app
app = Flask(__name__)

# Secret key for future login sessions
app.secret_key = config["security"]["secret_key"]

# Initialize database
init_database(config["database"]["path"])

#Initialize Storage Service
storage_service = StorageService(
    config["storage"]["root"],
    config
)

#Initialize User Service
user_service = UserService(
    config["database"]["path"]
)

# Register routes and services
app.register_blueprint(main_bp)
app.register_blueprint(auth_bp)
app.register_blueprint(files_bp)
app.register_blueprint(users_bp)
app.storage_service = storage_service
app.user_service = user_service

#make sure admin account is always exists
if not user_service.user_exists("owner"):
    user_service.create_user(
        username="owner",
        email="owner@localhost",
        password="owner@123",
        is_admin=True
    )

    print("[INFO] Default admin created")

@app.after_request
def add_no_cache_headers(response):
    response.headers["Cache-Control"] = (
        "no-store, no-cache, must-revalidate, max-age=0"
    )
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    
    return response

'''
print(user_service.authenticate(
    "owner", "owner@123"
))'''

if __name__ == "__main__":
    print("[Info] : Server is started")
    serve(
        app,
        host = "127.0.0.1",
        port = 5000,
        threads=8
    )
    print("[Info] : Server Stopped")

    '''
    app.run(
        host=config["server"]["host"],
        port=config["server"]["port"],
        debug=config["server"]["debug"]
    )
    '''