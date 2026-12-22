/** Title, a sentence, two list lines and table cells to show labels around. */
type Sample = [string, string, string, string, string, string];

export const samples: Record<string, Sample> = {
  en: [
    'Weekly plan',
    'The first draft is ready to read.',
    'Collect notes',
    'Send the draft',
    'Name',
    'Date',
  ],
  'zh-TW': [
    '每週計畫',
    '初稿已經可以閱讀了。',
    '整理筆記',
    '寄出初稿',
    '名稱',
    '日期',
  ],
  ja: [
    '今週の予定',
    '最初の下書きができました。',
    'メモをまとめる',
    '下書きを送る',
    '名前',
    '日付',
  ],
  ko: [
    '주간 계획',
    '첫 번째 초안을 읽을 수 있습니다.',
    '메모 정리',
    '초안 보내기',
    '이름',
    '날짜',
  ],
  es: [
    'Plan semanal',
    'El primer borrador está listo.',
    'Reunir las notas',
    'Enviar el borrador',
    'Nombre',
    'Fecha',
  ],
  fr: [
    'Programme de la semaine',
    'Le premier brouillon est prêt.',
    'Réunir les notes',
    'Envoyer le brouillon',
    'Nom',
    'Date',
  ],
  de: [
    'Wochenplan',
    'Der erste Entwurf ist fertig.',
    'Notizen sammeln',
    'Entwurf senden',
    'Name',
    'Datum',
  ],
  'pt-BR': [
    'Plano da semana',
    'O primeiro rascunho está pronto.',
    'Reunir as notas',
    'Enviar o rascunho',
    'Nome',
    'Data',
  ],
  ar: [
    'خطة الأسبوع',
    'المسودة الأولى جاهزة للقراءة.',
    'جمع الملاحظات',
    'إرسال المسودة',
    'الاسم',
    'التاريخ',
  ],
};

export function markdown(language: string, picture: string) {
  const [title, line, one, two, name, date] = samples[language] ?? samples.en;
  return `# ${title}

${line} [HeroUI Editor](https://heroui-editor.tszones.com)

1. ${one}
2. ${two}

| ${name} | ${date} | HeroUI |
| --- | --- | --- |
| ${one} | 2026-12-22 | 12 |
| ${two} | 2026-12-23 | 7 |

![](${picture})

\`\`\`js
const total = 3;
\`\`\`

## ${two}

${line}`;
}
