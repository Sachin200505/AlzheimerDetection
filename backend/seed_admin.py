from database import User

def seed_admin():
    print("Seeding initial admin user into MongoDB...")
    try:
        existing = User.get_by_identity("admin")
        if existing:
            print("User 'admin' already exists.")
        else:
            admin = User("admin", "Physician", "admin@alzdetect.clinical", password="admin")
            admin.save()
            print("SUCCESS: admin/admin created in MongoDB.")
    except Exception as e:
        print(f"SEED ERROR: {e}")

if __name__ == "__main__":
    seed_admin()
