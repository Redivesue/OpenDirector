import re

CONTRACT_MESSAGES = {
    'version_required': (
        'expectedVersions 缺少本命令修改对象的当前版本。请读取每个对象的当前版本（query object.get --object-id ID），'
        '并一次全部提供：expectedVersions += [{entries}]；CLI：{options}',
        'expectedVersions missing current versions for objects this command changes. '
        'Read each current revision (query object.get --object-id ID) and send all of them: '
        'expectedVersions += [{entries}]; CLI: {options}',
    ),
    'use_canvas_move': (
        'canvas.update 只带 position、不带 parentId 时是移动节点，请改用 canvas.move（如需换分组，再加 parentId）：'
        '{command}；CLI：{cli}',
        'canvas.update with position but no parentId is a move. Use canvas.move instead '
        '(add parentId only to change its group): {command}; CLI: {cli}',
    ),
    'split_canvas_update': (
        'canvas.update 同时修改了 position 和 {fields}，但没有 parentId；位置只能用 canvas.move 修改。请分两步提交，'
        '先移动：{command}；CLI：{cli}；再用第一步回执中该节点的新版本（MOVED_REVISION）提交其余字段：{update}；CLI：{update_cli}',
        'canvas.update changes position and {fields} without parentId; position changes go through canvas.move. '
        'Send two commands. First move: {command}; CLI: {cli}; then send the other fields with the node revision '
        'from the first receipt (MOVED_REVISION): {update}; CLI: {update_cli}',
    ),
    'revision_conflict': (
        '内容在读取后已被修改：当前版本为 {current}，提供的是 {expected}。请重新读取后再试。',
        'This item changed since it was loaded: it is at revision {current}, expected {expected}. Reload it and try again.',
    ),
    'help_field_invalid': (
        '字段路径 {requested} 无效。最近的合法路径：{nearest}；{level} 层可用字段：{fields}；示例：{example}',
        'Invalid schema field path {requested}. Nearest valid path: {nearest}; fields at {level}: {fields}; example: {example}',
    ),
}


def _pattern(template: str) -> re.Pattern:
    parts = re.split(r'\{(\w+)\}', template)
    return re.compile(''.join(re.escape(part) if index % 2 == 0 else f'(?P<{part}>.*?)'
                              for index, part in enumerate(parts)), re.DOTALL)


_PATTERNS = {code: _pattern(texts[1]) for code, texts in CONTRACT_MESSAGES.items()}


def contract_text(code: str, **fields: object) -> str:
    return CONTRACT_MESSAGES[code][1].format(**fields)


def contract_message(code: str | None, language: str | None, message: str) -> str | None:
    pattern = _PATTERNS.get(code or '')
    match = pattern.fullmatch(message) if pattern else None
    if match is None:
        return None
    primary = (language or '').strip().split(',', 1)[0].split(';', 1)[0].strip().lower()
    if primary and not primary.startswith('zh'):
        return message
    return CONTRACT_MESSAGES[code][0].format(**match.groupdict())
