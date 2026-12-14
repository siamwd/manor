from django.core.files.storage import FileSystemStorage


def _is_remote(name):
    return bool(name) and name.startswith(("http://", "https://"))


class MediaStorage(FileSystemStorage):
    """Local media storage that also accepts full image URLs as file names.

    Lets demo products point at hosted images (e.g. Unsplash) without
    copying the files into backend/media/.
    """

    def url(self, name):
        if _is_remote(name):
            return name
        return super().url(name)

    def exists(self, name):
        if _is_remote(name):
            return True
        return super().exists(name)

    def delete(self, name):
        if _is_remote(name):
            return
        super().delete(name)
