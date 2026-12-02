"""Bilingual (zh, en) command-contract diagnostics followed by a language-neutral detail."""

CONTRACT_MESSAGES = {
    'version_required': (
        'expectedVersions 缺少本命令修改对象的当前版本。请读取每个对象的当前版本（query object.get --object-id ID），并一次全部提供：',
        'expectedVersions missing current versions for objects this command changes. '
        'Read each current revision (query object.get --object-id ID) and send all of them:',
    ),
    'use_canvas_move': (
        'canvas.update 只带 position、不带 parentId 时是移动节点，请改用 canvas.move（如需换分组，再加 parentId）：',
        'canvas.update with position but no parentId is a move. Use canvas.move instead (add parentId only to change its group):',
    ),
    'revision_conflict': (
        '对象已被修改，请重新读取后再修改：',
        'Object changed; reread before modifying:',
    ),
    'help_field_invalid': (
        '字段路径无效。最近的合法路径和当前层可用字段：',
        'Invalid schema field path. Nearest valid path and the fields available at this level:',
    ),
}


def contract_text(code: str, detail: str) -> str:
    return f'{CONTRACT_MESSAGES[code][1]} {detail}'


def contract_message(code: str | None, language: str | None, message: str) -> str | None:
    texts = CONTRACT_MESSAGES.get(code or '')
    if texts is None or not message.startswith(texts[1]):
        return None
    primary = (language or '').strip().split(',', 1)[0].split(';', 1)[0].strip().lower()
    if primary and not primary.startswith('zh'):
        return message
    detail = message.removeprefix(texts[1]).strip()
    return f'{texts[0]}{detail}' if detail else texts[0]
