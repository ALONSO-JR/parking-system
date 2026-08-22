"""Initial migration

Revision ID: 001
Revises: 
Create Date: 2024-01-01 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Users table
    op.create_table(
        'users',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('email', sa.String(255), nullable=False),
        sa.Column('hashed_password', sa.String(255), nullable=False),
        sa.Column('full_name', sa.String(255), nullable=True),
        sa.Column('role', sa.Enum('admin', 'operator', 'user', name='userrole'), nullable=False, server_default='user'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('email')
    )
    op.create_index('ix_users_email', 'users', ['email'], unique=True)
    op.create_index('ix_users_id', 'users', ['id'], unique=False)

    # Vehicles table
    op.create_table(
        'vehicles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('plate', sa.String(20), nullable=False),
        sa.Column('vehicle_type', sa.Enum('car', 'motorcycle', 'truck', 'bus', 'other', name='vehicletype'), nullable=False, server_default='car'),
        sa.Column('brand', sa.String(100), nullable=True),
        sa.Column('model', sa.String(100), nullable=True),
        sa.Column('color', sa.String(50), nullable=True),
        sa.Column('owner_id', sa.Integer(), nullable=False),
        sa.Column('rfid_tag', sa.String(50), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.ForeignKeyConstraint(['owner_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('plate'),
        sa.UniqueConstraint('rfid_tag')
    )
    op.create_index('ix_vehicles_plate', 'vehicles', ['plate'], unique=True)
    op.create_index('ix_vehicles_rfid_tag', 'vehicles', ['rfid_tag'], unique=True)
    op.create_index('ix_vehicles_id', 'vehicles', ['id'], unique=False)

    # Parking Spots table
    op.create_table(
        'parking_spots',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('spot_number', sa.String(20), nullable=False),
        sa.Column('floor', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('zone', sa.String(50), nullable=True),
        sa.Column('vehicle_type', sa.Enum('car', 'motorcycle', 'truck', 'bus', 'other', name='vehicletype'), nullable=False, server_default='car'),
        sa.Column('is_occupied', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_reserved', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_disabled', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('sensor_id', sa.String(50), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('spot_number'),
        sa.UniqueConstraint('sensor_id')
    )
    op.create_index('ix_parking_spots_spot_number', 'parking_spots', ['spot_number'], unique=True)
    op.create_index('ix_parking_spots_id', 'parking_spots', ['id'], unique=False)

    # Tariffs table
    op.create_table(
        'tariffs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('vehicle_type', sa.Enum('car', 'motorcycle', 'truck', 'bus', 'other', name='vehicletype'), nullable=False),
        sa.Column('price_per_hour', sa.Numeric(10, 2), nullable=False),
        sa.Column('price_per_day', sa.Numeric(10, 2), nullable=True),
        sa.Column('price_per_month', sa.Numeric(10, 2), nullable=True),
        sa.Column('free_minutes', sa.Integer(), nullable=False, server_default='15'),
        sa.Column('max_daily_hours', sa.Integer(), nullable=False, server_default='24'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_tariffs_id', 'tariffs', ['id'], unique=False)

    # Tickets table
    op.create_table(
        'tickets',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('ticket_number', sa.String(30), nullable=False),
        sa.Column('vehicle_id', sa.Integer(), nullable=False),
        sa.Column('spot_id', sa.Integer(), nullable=True),
        sa.Column('entry_time', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.Column('exit_time', sa.DateTime(), nullable=True),
        sa.Column('status', sa.Enum('active', 'paid', 'exited', 'cancelled', 'lost', name='ticketstatus'), nullable=False, server_default='active'),
        sa.Column('entry_method', sa.String(20), nullable=False, server_default='manual'),
        sa.Column('exit_method', sa.String(20), nullable=True),
        sa.Column('entry_plate_image', sa.String(500), nullable=True),
        sa.Column('exit_plate_image', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.ForeignKeyConstraint(['vehicle_id'], ['vehicles.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['spot_id'], ['parking_spots.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('ticket_number')
    )
    op.create_index('ix_tickets_ticket_number', 'tickets', ['ticket_number'], unique=True)
    op.create_index('ix_tickets_id', 'tickets', ['id'], unique=False)
    op.create_index('ix_tickets_vehicle_status', 'tickets', ['vehicle_id', 'status'], unique=False)
    op.create_index('ix_tickets_entry_time', 'tickets', ['entry_time'], unique=False)

    # Subscriptions table
    op.create_table(
        'subscriptions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('vehicle_id', sa.Integer(), nullable=False),
        sa.Column('tariff_id', sa.Integer(), nullable=False),
        sa.Column('start_date', sa.DateTime(), nullable=False),
        sa.Column('end_date', sa.DateTime(), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('auto_renew', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['vehicle_id'], ['vehicles.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['tariff_id'], ['tariffs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_subscriptions_id', 'subscriptions', ['id'], unique=False)

    # Payments table
    op.create_table(
        'payments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('ticket_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('amount', sa.Numeric(10, 2), nullable=False),
        sa.Column('method', sa.Enum('cash', 'card', 'mobile', 'subscription', 'free', name='paymentmethod'), nullable=False),
        sa.Column('transaction_id', sa.String(100), nullable=True),
        sa.Column('status', sa.String(20), nullable=False, server_default='pending'),
        sa.Column('paid_at', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.ForeignKeyConstraint(['ticket_id'], ['tickets.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('transaction_id')
    )
    op.create_index('ix_payments_id', 'payments', ['id'], unique=False)
    op.create_index('ix_payments_ticket_id', 'payments', ['ticket_id'], unique=False)
    op.create_index('ix_payments_ticket_status', 'payments', ['ticket_id', 'status'], unique=False)

    # Barrier Logs table
    op.create_table(
        'barrier_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('barrier_type', sa.String(20), nullable=False),
        sa.Column('action', sa.String(20), nullable=False),
        sa.Column('trigger_source', sa.String(50), nullable=True),
        sa.Column('plate', sa.String(20), nullable=True),
        sa.Column('success', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_barrier_logs_id', 'barrier_logs', ['id'], unique=False)

    # System Config table
    op.create_table(
        'system_config',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('key', sa.String(100), nullable=False),
        sa.Column('value', sa.Text(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('key')
    )
    op.create_index('ix_system_config_id', 'system_config', ['id'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_system_config_id', table_name='system_config')
    op.drop_table('system_config')
    
    op.drop_index('ix_barrier_logs_id', table_name='barrier_logs')
    op.drop_table('barrier_logs')
    
    op.drop_index('ix_payments_ticket_status', table_name='payments')
    op.drop_index('ix_payments_ticket_id', table_name='payments')
    op.drop_index('ix_payments_id', table_name='payments')
    op.drop_table('payments')
    
    op.drop_index('ix_subscriptions_id', table_name='subscriptions')
    op.drop_table('subscriptions')
    
    op.drop_index('ix_tickets_entry_time', table_name='tickets')
    op.drop_index('ix_tickets_vehicle_status', table_name='tickets')
    op.drop_index('ix_tickets_id', table_name='tickets')
    op.drop_index('ix_tickets_ticket_number', table_name='tickets')
    op.drop_table('tickets')
    
    op.drop_index('ix_tariffs_id', table_name='tariffs')
    op.drop_table('tariffs')
    
    op.drop_index('ix_parking_spots_id', table_name='parking_spots')
    op.drop_index('ix_parking_spots_spot_number', table_name='parking_spots')
    op.drop_table('parking_spots')
    
    op.drop_index('ix_vehicles_id', table_name='vehicles')
    op.drop_index('ix_vehicles_rfid_tag', table_name='vehicles')
    op.drop_index('ix_vehicles_plate', table_name='vehicles')
    op.drop_table('vehicles')
    
    op.drop_index('ix_users_id', table_name='users')
    op.drop_index('ix_users_email', table_name='users')
    op.drop_table('users')
    
    # Drop enums
    op.execute("DROP TYPE IF EXISTS userrole")
    op.execute("DROP TYPE IF EXISTS vehicletype")
    op.execute("DROP TYPE IF EXISTS ticketstatus")
    op.execute("DROP TYPE IF EXISTS paymentmethod")