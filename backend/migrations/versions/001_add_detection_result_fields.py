"""add_detection_result_fields

Revision ID: 001_add_detection_result_fields
Revises: 
Create Date: 2026-08-08 20:12:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '001_add_detection_result_fields'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('detection_results', sa.Column('bbox_xmin', sa.Integer(), nullable=True))
    op.add_column('detection_results', sa.Column('bbox_ymin', sa.Integer(), nullable=True))
    op.add_column('detection_results', sa.Column('bbox_xmax', sa.Integer(), nullable=True))
    op.add_column('detection_results', sa.Column('bbox_ymax', sa.Integer(), nullable=True))
    op.add_column('detection_results', sa.Column('ai_count', sa.Integer(), nullable=False, server_default='0'))
    op.add_column('detection_results', sa.Column('final_count', sa.Integer(), nullable=False, server_default='0'))
    op.add_column('detection_results', sa.Column('verified', sa.Integer(), nullable=False, server_default='0'))


def downgrade() -> None:
    op.drop_column('detection_results', 'verified')
    op.drop_column('detection_results', 'final_count')
    op.drop_column('detection_results', 'ai_count')
    op.drop_column('detection_results', 'bbox_ymax')
    op.drop_column('detection_results', 'bbox_xmax')
    op.drop_column('detection_results', 'bbox_ymin')
    op.drop_column('detection_results', 'bbox_xmin')
