"""add_detection_provider_to_scans

Revision ID: 002_add_detection_provider_to_scans
Revises: 001_add_detection_result_fields
Create Date: 2026-08-09 14:40:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '002_add_detection_provider_to_scans'
down_revision: Union[str, None] = '001_add_detection_result_fields'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _column_exists(table_name: str, column_name: str) -> bool:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    columns = [col["name"] for col in inspector.get_columns(table_name)]
    return column_name in columns


def upgrade() -> None:
    if not _column_exists("scans", "detection_provider"):
        op.add_column('scans', sa.Column('detection_provider', sa.String(length=50), nullable=True, server_default='mock'))
    if not _column_exists("scans", "model"):
        op.add_column('scans', sa.Column('model', sa.String(length=100), nullable=True))


def downgrade() -> None:
    if _column_exists("scans", "model"):
        op.drop_column('scans', 'model')
    if _column_exists("scans", "detection_provider"):
        op.drop_column('scans', 'detection_provider')
