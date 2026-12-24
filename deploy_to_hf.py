"""Put the web page online as a free Hugging Face Space.

Log in once with `hf auth login`, then run:  python deploy_to_hf.py
Run it again after notebook 3 to update the live page.
"""
from huggingface_hub import HfApi

SPACE = "MaulikS27/RailSmart-DelayNet"

# A Space reads its settings from the top of its own README
space_readme = """---
title: RailSmart DelayNet
emoji: 🚆
colorFrom: yellow
colorTo: blue
sdk: static
app_file: index.html
pinned: false
short_description: Predict Indian train delays with a PyTorch neural network
---

How late will an Indian train be at its next station? A PyTorch neural network,
running right in your browser. Made by Maulik, Sakshi and Shounak.

Source code: https://github.com/MaulikSavaliya27/RailSmart-DelayNet
"""

api = HfApi()
api.create_repo(SPACE, repo_type="space", space_sdk="static", exist_ok=True)

# Only the page itself goes online: index.html and the web folder
api.upload_folder(
    repo_id=SPACE,
    repo_type="space",
    folder_path=".",
    allow_patterns=["index.html", "web/*"],
    commit_message="Update the web page",
)
api.upload_file(
    repo_id=SPACE,
    repo_type="space",
    path_or_fileobj=space_readme.encode("utf-8"),
    path_in_repo="README.md",
    commit_message="Update the Space settings",
)

print("Live at https://huggingface.co/spaces/" + SPACE)
