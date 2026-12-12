"""Invariant command group metadata shared by CLI discovery and Agent prompts."""

GROUP_HELP = {
    "project": "List, inspect, create, rename, trash or restore projects.",
    "model": "Inspect available model configurations and input capabilities.",
    "voice": "List, create or delete voices on a configured speech service.",
    "asset": "Import or download files and manage registered project assets.",
    "canvas": "Display, arrange, hide and configure canvas items.",
    "image": "Create a configured image node with image create.",
    "audio": "Create speech or dubbing nodes, or reconfigure an existing audio node for TTS.",
    "ref": "List or add a typed reference between canvas items.",
    "video": "Create video generation nodes or trim a source video.",
    "job": "Inspect, wait for, cancel or recover generation jobs.",
    "receipt": "Inspect persisted receipts for earlier commands or operation IDs.",
    "artifact": "Register files from the active agent execution directory.",
    "generation-spec": "Create, edit and restore generation settings and prompts.",
    "reference": "Add, update, restore or remove generation input references.",
    "generation": "Submit a configured generation task.",
    "result": "Select a generated result for adoption.",
    "editor": "Create and save editable media documents.",
    "timeline": "Assemble and inspect editable timelines, move audio clips or discover resources.",
    "motion": "Inspect skills, inspect or edit scenes, preview frames and render Web Motion documents.",
    "pipeline": "Plan, run, pause, resume, cancel and retry canvas Pipelines.",
    "group": "Save and publish segment run plans.",
    "history": "Undo or redo reversible project operations.",
    "creation": "Apply multiple project operations atomically.",
}

QUERY_HELP = "Read project objects, versions, previews or execution status."
GROUP_INDEX = "\n".join(f"{name} — {help}" for name, help in GROUP_HELP.items()) + "\nquery — " + QUERY_HELP


def field_lines(details: dict) -> list[str]:
    """Render one schema level, retaining paths for explicit union/array descent."""
    import json
    def line(path, value, required=False):
        shape = {key: item for key, item in value.items()
                 if key not in {'path', 'description', 'branches', 'fields', 'items'}}
        if value.get('branches'):
            shape['variants'] = [branch['path'] for branch in value['branches'].values()]
        suffix = (' — ' + value['description'].splitlines()[0]) if value.get('description') else ''
        return path + ('*' if required else '') + ': ' + json.dumps(shape, ensure_ascii=False, separators=(',', ':')) + suffix
    lines = [line(details.get('path') or '$', details)]
    for name, field in details.get('fields', {}).items():
        lines.append(line(field.get('path', name), field, name in details.get('required', [])))
    for branch in details.get('branches', {}).values():
        lines.append(line(branch['path'], branch))
    if details.get('items'):
        lines.append(line(details['items']['path'], details['items']))
    return lines
