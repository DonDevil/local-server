import sqlite3
import bcrypt

class UserService:

    def __init__(self, db_path):
        self.db_path = db_path
    
    def get_connection(self):

        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row

        return conn

    def user_exists(self, username):
        conn = self.get_connection()
        user = conn.execute(
            """
            SELECT id
            FROM users
            WHERE username = ?
            """,
            (username,)
        ).fetchone()

        conn.close()

        return user is not None
    
    def email_exists(self, email):

        conn = self.get_connection()
        user = conn.execute(
            """
            SELECT id
            FROM users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

        conn.close()

        return user is not None

    def create_user(self, username, email, password, is_admin=False):
        
        password_hash = bcrypt.hashpw(
            password.encode(),
            bcrypt.gensalt()
        ).decode()

        conn = self.get_connection()

        conn.execute(
            """
            INSERT INTO users
            (
                username,
                email,
                password_hash,
                is_admin
            )
            VALUES (?, ?, ?, ?)
            """,
            (
                username,
                email,
                password_hash,
                int(is_admin)
            )
        )

        conn.commit()
        conn.close()

        return True
    
    def get_user_by_username(self, username):

        conn = self.get_connection()

        user = conn.execute(
            """
            SELECT *
            FROM users
            WHERE username = ?
            """,
            (username,)
        ).fetchone()

        conn.close()

        return user
    
    def get_user_by_email(self, email):

        conn = self.get_connection()
        user = conn.execute(
            """
            SELECT *
            FROM users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

        conn.close()

        return user
    
    def authenticate(self, username_or_email, password):

        conn = self.get_connection()

        user = conn.execute(
            """
            SELECT *
            FROM users
            WHERE username = ?
                OR email = ?
            """,
            (
                username_or_email,
                username_or_email
            )
        ).fetchone()

        conn.close()

        if not user:
            return None
        
        if not user["is_active"]:
            return None
        
        if bcrypt.checkpw(password.encode(), user["password_hash"].encode()):
            return {
                "id": user["id"],
                "username": user["username"],
                "email": user["email"],
                "is_admin": bool(user["is_admin"])
            }
        return None
    
    def save_reset_otp(self, email, otp, expiry):

        conn = self.get_connection()

        conn.execute(
            """
            UPDATE users
            SET
                reset_otp = ?,
                reset_expiry = ?
            WHERE email = ?
            """,
            (
                otp,
                expiry,
                email
            )
        )

        conn.commit()
        conn.close()
    
    def update_password(self, user_id, password):
        password_hash = bcrypt.hashpw(
            password.encode(),
            bcrypt.gensalt()
        ).decode()

        conn = self.get_connection()

        conn.execute(
            """
            UPDATE users
            SET
                password_hash = ?,
                reset_otp = NULL,
                reset_expiry = NULL
            WHERE id = ?
            """,
            (
                password_hash,
                user_id
            )
        )

        conn.commit()
        conn.close()

    def get_user_by_id(self, user_id):

        conn = self.get_connection()

        user = conn.execute(
            """
            SELECT
                id,
                username,
                email,
                is_admin,
                is_active,
                created_at
            FROM users
            WHERE id = ?
            """,
            (user_id,)
        ).fetchone()

        conn.close()

        return dict(user) if user else None

    def verify_user_password(self, user_id, password):

        conn = self.get_connection()

        user = conn.execute(
            """
            SELECT password_hash
            FROM users
            WHERE id = ?
            """,
            (user_id,)
        ).fetchone()

        conn.close()

        if not user:
            return False

        return bcrypt.checkpw(password.encode(), user["password_hash"].encode())
    
    def get_all_users(self):

        conn = self.get_connection()

        users = conn.execute(
            """
            SELECT
                id,
                username,
                email,
                is_admin,
                is_active,
                created_at
            From users
            ORDER BY username
            """
        ).fetchall()

        conn.close()

        return [dict(user) for user in users]
    
    def set_active(self, user_id, active):

        conn = self.get_connection()
        conn.execute(
            """
            UPDATE users
            SET is_Active = ?
            WHERE id = ?
            """,
            (
                int(active),
                user_id
            )
        )

        conn.commit()
        conn.close()

    def delete_user(self, user_id):
        conn = self.get_connection()

        cursor = conn.execute(
            """
            DELETE FROM users
            WHERE id = ?
            """,
            (user_id,)
        )

        deleted = cursor.rowcount

        conn.commit()
        conn.close()

        return deleted > 0

    