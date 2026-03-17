from django.core.management.base import BaseCommand

from apps.categories.models import Category

DEFAULTS = {
    'income': [
        {'name': 'Salary',      'icon': '💼', 'color': '#22c55e'},
        {'name': 'Freelance',   'icon': '💻', 'color': '#16a34a'},
        {'name': 'Investment',  'icon': '📈', 'color': '#15803d'},
        {'name': 'Gift',        'icon': '🎁', 'color': '#4ade80'},
        {'name': 'Other Income','icon': '💰', 'color': '#86efac'},
    ],
    'expense': [
        {
            'name': 'Food', 'icon': '🍽️', 'color': '#f59e0b',
            'children': [
                {'name': 'Groceries',   'icon': '🛒', 'color': '#f59e0b'},
                {'name': 'Restaurants', 'icon': '🍜', 'color': '#f59e0b'},
                {'name': 'Coffee',      'icon': '☕', 'color': '#f59e0b'},
            ],
        },
        {
            'name': 'Transport', 'icon': '🚗', 'color': '#3b82f6',
            'children': [
                {'name': 'Public Transport', 'icon': '🚌', 'color': '#3b82f6'},
                {'name': 'Taxi',             'icon': '🚕', 'color': '#3b82f6'},
                {'name': 'Car',              'icon': '⛽', 'color': '#3b82f6'},
            ],
        },
        {
            'name': 'Housing', 'icon': '🏠', 'color': '#8b5cf6',
            'children': [
                {'name': 'Rent',        'icon': '🔑', 'color': '#8b5cf6'},
                {'name': 'Utilities',   'icon': '💡', 'color': '#8b5cf6'},
                {'name': 'Maintenance', 'icon': '🔧', 'color': '#8b5cf6'},
            ],
        },
        {
            'name': 'Health', 'icon': '❤️', 'color': '#ef4444',
            'children': [
                {'name': 'Medicine', 'icon': '💊', 'color': '#ef4444'},
                {'name': 'Doctor',   'icon': '🏥', 'color': '#ef4444'},
            ],
        },
        {
            'name': 'Entertainment', 'icon': '🎮', 'color': '#ec4899',
            'children': [
                {'name': 'Movies', 'icon': '🎬', 'color': '#ec4899'},
                {'name': 'Games',  'icon': '🕹️', 'color': '#ec4899'},
                {'name': 'Sports', 'icon': '⚽', 'color': '#ec4899'},
            ],
        },
        {'name': 'Shopping',  'icon': '🛍️', 'color': '#f97316'},
        {'name': 'Education', 'icon': '📚', 'color': '#06b6d4'},
        {'name': 'Travel',    'icon': '✈️', 'color': '#0ea5e9'},
        {'name': 'Other',     'icon': '📦', 'color': '#6b7280'},
    ],
}


class Command(BaseCommand):
    help = 'Seed default system categories'

    def handle(self, *args, **options):
        created = 0

        for cat_type, items in DEFAULTS.items():
            for item in items:
                children = item.pop('children', [])
                parent, was_created = Category.objects.get_or_create(
                    name=item['name'],
                    type=cat_type,
                    is_default=True,
                    user=None,
                    defaults={'icon': item['icon'], 'color': item['color']},
                )
                if was_created:
                    created += 1

                for child in children:
                    _, child_created = Category.objects.get_or_create(
                        name=child['name'],
                        type=cat_type,
                        is_default=True,
                        user=None,
                        parent=parent,
                        defaults={'icon': child['icon'], 'color': child['color']},
                    )
                    if child_created:
                        created += 1

                item['children'] = children  # restore for idempotency

        self.stdout.write(self.style.SUCCESS(f'Done. Created {created} categories.'))
