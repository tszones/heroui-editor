import { renderDocumentHtml } from 'heroui-editor/reader';
import { describeDocument } from './describe-document';
import { emailBlocks } from './email-blocks';

/** `preview` is the gray line that mail programs show next to the subject. */
export function renderNoteEmail(content: unknown) {
  const { title, description } = describeDocument(content);
  const body = renderDocumentHtml(content, { components: emailBlocks });
  const preview = description.replace(
    /[&<>]/g,
    (sign) => `&#${sign.charCodeAt(0)};`
  );
  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body style="margin:0;background-color:#f4f4f4">
<div style="display:none">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff">
<tr><td style="padding:16px 32px;color:#222222;font:16px/1.6 Arial,sans-serif">
${body}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  return { subject: title, html };
}
