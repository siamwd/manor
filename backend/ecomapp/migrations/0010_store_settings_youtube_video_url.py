from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("ecomapp", "0009_payment_logo"),
    ]

    operations = [
        migrations.AddField(
            model_name="storesettings",
            name="youtube_video_url",
            field=models.URLField(blank=True, default="", max_length=500),
        ),
    ]
