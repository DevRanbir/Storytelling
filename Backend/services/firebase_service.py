import firebase_admin
from firebase_admin import credentials, firestore, db
from config import Config
import os

# Initialize Firebase Admin
cred_path = Config.FIREBASE_SERVICE_ACCOUNT_KEY
firestore_db = None
rtdb_ref = None

if os.path.exists(cred_path):
    try:
        cred = credentials.Certificate(cred_path)
        
        # Initialize Firebase with optional RTDB URL
        database_url = os.getenv("FIREBASE_DATABASE_URL")
        if database_url:
            firebase_admin.initialize_app(cred, {
                'databaseURL': database_url
            })
            print(f"Firebase initialized with Realtime Database: {database_url}")
        else:
            firebase_admin.initialize_app(cred)
            print("Firebase initialized without Realtime Database (FIREBASE_DATABASE_URL not set)")
        
        # Initialize Firestore
        firestore_db = firestore.client()
        print("Firestore client initialized successfully")
        
        # Initialize RTDB only if URL was provided
        if database_url:
            try:
                rtdb_ref = db.reference()
                print("Realtime Database reference initialized successfully")
            except Exception as rtdb_error:
                print(f"Warning: Could not initialize Realtime Database: {rtdb_error}")
                rtdb_ref = None
        else:
            print("Realtime Database not configured (FIREBASE_DATABASE_URL not set)")
            rtdb_ref = None
            
    except Exception as e:
        print(f"Error initializing Firebase: {e}")
        print(f"Firebase credentials path: {cred_path}")
        firestore_db = None
        rtdb_ref = None
else:
    print(f"Warning: Firebase credentials not found at {cred_path}. Firebase features will not work.")
    firestore_db = None
    rtdb_ref = None

def get_firestore_db():
    return firestore_db

def get_rtdb_ref():
    return rtdb_ref
