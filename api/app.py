"""Flask API for timetable scheduler"""
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import timedelta
import sys
sys.path.append('..')
from src.scheduler import TimetableScheduler
from src.utils import load_data
import json

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///timetable.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = 'your-secret-key-change-in-production'
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)

db = SQLAlchemy(app)
jwt = JWTManager(app)

# Database Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)

class ClassConfig(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    academic_year = db.Column(db.String(20), nullable=False)
    sections = db.Column(db.Text, nullable=False)  # JSON string
    number_of_sections = db.Column(db.Integer, nullable=False)

class Teacher(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    subject = db.Column(db.String(100), nullable=False)

class ScheduleConfig(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    working_days = db.Column(db.Text, nullable=False)  # JSON string
    start_time = db.Column(db.String(10), nullable=False)
    end_time = db.Column(db.String(10), nullable=False)
    period_duration = db.Column(db.Integer, nullable=False)

# Initialize database
with app.app_context():
    db.create_all()

@app.route('/api/auth/signup', methods=['POST'])
def signup():
    """User signup"""
    try:
        data = request.json
        username = data.get('username')
        email = data.get('email')
        password = data.get('password')

        if not username or not email or not password:
            return jsonify({'error': 'Missing required fields'}), 400

        # Check if user exists
        if User.query.filter_by(email=email).first():
            return jsonify({'error': 'Email already registered'}), 400

        # Create new user
        password_hash = generate_password_hash(password)
        new_user = User(username=username, email=email, password_hash=password_hash)
        db.session.add(new_user)
        db.session.commit()

        return jsonify({'message': 'User created successfully'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    """User login"""
    try:
        data = request.json
        email = data.get('email')
        password = data.get('password')

        if not email or not password:
            return jsonify({'error': 'Missing email or password'}), 400

        user = User.query.filter_by(email=email).first()
        
        if not user or not check_password_hash(user.password_hash, password):
            return jsonify({'error': 'Invalid email or password'}), 401

        # Create access token
        access_token = create_access_token(identity=user.id)
        
        return jsonify({
            'token': access_token,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email
            }
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/config/class', methods=['POST'])
@jwt_required()
def save_class_config():
    """Save class configuration"""
    try:
        user_id = get_jwt_identity()
        data = request.json
        
        # Delete existing config
        ClassConfig.query.filter_by(user_id=user_id).delete()
        
        # Create new config
        config = ClassConfig(
            user_id=user_id,
            academic_year=data['academicYear'],
            sections=json.dumps(data['sections']),
            number_of_sections=data['numberOfSections']
        )
        db.session.add(config)
        db.session.commit()
        
        return jsonify({'message': 'Class configuration saved'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/config/teachers', methods=['POST'])
@jwt_required()
def save_teachers():
    """Save teachers"""
    try:
        user_id = get_jwt_identity()
        data = request.json
        
        # Delete existing teachers
        Teacher.query.filter_by(user_id=user_id).delete()
        
        # Add new teachers
        for teacher_data in data['teachers']:
            teacher = Teacher(
                user_id=user_id,
                name=teacher_data['name'],
                subject=teacher_data['subject']
            )
            db.session.add(teacher)
        
        db.session.commit()
        return jsonify({'message': 'Teachers saved'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/config/schedule', methods=['POST'])
@jwt_required()
def save_schedule_config():
    """Save schedule configuration"""
    try:
        user_id = get_jwt_identity()
        data = request.json
        
        # Delete existing config
        ScheduleConfig.query.filter_by(user_id=user_id).delete()
        
        # Create new config
        config = ScheduleConfig(
            user_id=user_id,
            working_days=json.dumps(data['workingDays']),
            start_time=data['startTime'],
            end_time=data['endTime'],
            period
def generate_schedule():
    """Generate timetable from provided data"""
    try:
        data = request.json
        
        scheduler = TimetableScheduler(
            courses=data['courses'],
            teachers=data['teachers'],
            rooms=data['rooms'],
            time_slots=data['time_slots']
        )
        
        scheduler.create_variables()
        scheduler.add_constraints()
        result = scheduler.solve()
        
        if result:
            return jsonify({'success': True, 'schedule': result})
        else:
            return jsonify({'success': False, 'error': 'No valid schedule found'}), 400
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/data', methods=['GET'])
def get_sample_data():
    """Get sample data"""
    data = load_data('../data/sample_data.json')
    return jsonify(data)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
