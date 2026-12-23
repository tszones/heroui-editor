/** What people ask before they buy the paid editor. */
export const faq = {
  title: 'Before you buy',
  items: [
    {
      question: 'What does it not do?',
      answer:
        'Two people cannot type in the same page at once. If both change it, the first save wins and the other text is kept as a copy to compare and restore. It is a page, not a whole wiki: there is no page tree and no search across pages. The list of pages covers those kept in the browser; for your server you write an API route that lists and deletes them. There is no AI writing, no database view and no role that may only comment. Bugs we know of in the current version are listed under [How we test](/docs/how-we-test#the-paid-version).',
    },
    {
      question: 'Who maintains it?',
      answer:
        'TS Zones develops and maintains it. The source of the free core and every update to it are public [on GitHub](https://github.com/tszones/heroui-editor). If something does not work, write to [support@tszones.com](mailto:support@tszones.com). Both the free editor and Pro were first released in December 2026, and there are no customer stories yet.',
    },
    {
      question: 'What if you stop updating it?',
      answer:
        'Nothing calls a license server, and the versions you received are yours to use for good. A later major version of React or HeroUI may then need changes, and you would make them yourself in the source. The core editor underneath is MIT-licensed. What we tested, and what failed: [How we test](/docs/how-we-test).',
    },
    {
      question: 'Is this part of HeroUI Pro?',
      answer:
        'No. It is an independent project, not made by the HeroUI team, and needs no HeroUI Pro license. HeroUI Pro has its own [Rich Text Editor](https://heroui.pro/docs/react/components/rich-text-editor), a set of parts built on Tiptap that you put together. HeroUI Editor Pro is a ready-made document page built on Lexical, with storage, history and file export. It does not extend a Tiptap editor you already have.',
    },
    {
      question: 'Can I get a refund?',
      answer:
        'Yes, in full, within 14 days and without a reason. Write to [support@tszones.com](mailto:support@tszones.com). The license ends with the refund. See the [terms](/terms).',
    },
    {
      question: 'How do teams and client projects work?',
      answer:
        'Each developer who reads or modifies the source needs a separate seat and buys it with their own account. Colleagues who only use the finished app need none. You may use it in unlimited own and client products, including commercial ones. Developers on the client’s side who take over and read or modify the source need a seat each as well. The exact words are in section 2 of the [terms](/terms). For an invoice, write to [support@tszones.com](mailto:support@tszones.com).',
    },
    {
      question: 'Can I build this with the free editor?',
      answer:
        'Yes. The docs have code for [autosave](/docs/autosave) and [a database](/docs/save-to-a-database). The rest you would write yourself. For scale: in Pro 1.0.1, the version history is about 1,150 lines of source, cover and icon 1,250, and file export 8,100.',
    },
    {
      question: 'How is it different from Tiptap, BlockNote and Plate?',
      answer:
        'Tiptap’s [Notion-like template](https://tiptap.dev/docs/ui-components/templates/notion-like-editor) needs a [subscription](https://tiptap.dev/pricing) in production. BlockNote is free, but its columns and its Word and PDF export need a [commercial license](https://www.blocknotejs.org/pricing) in closed-source apps. Plate has comments, version comparison and Word export for free, as shadcn/ui parts you put together. If you need live collaboration or do not use HeroUI, take one of these three. The [comparison](/docs/compare) has the details.',
    },
    {
      question: 'How long are versions kept?',
      answer:
        'Every save of the last 30 minutes, then one for every 10 minutes of the last day, one for every hour of the last 30 days, and one a day after that. Named and restored versions always stay.',
    },
    {
      question: 'How much does it add to my app?',
      answer:
        'About 390 KB of JavaScript and CSS after gzip, if the app already uses HeroUI. The free editor alone adds 231 KB. The code and fonts for file export load when somebody first exports.',
    },
    {
      question: 'How fast is it with a long document?',
      answer:
        'We measured Pro 1.0.0 with 13,000 words in 500 blocks, 20 tables and no pictures. On a computer with a Ryzen 9 7945HX, in Chromium, the page opened in 0.5 seconds (slowest 0.8) and a typed letter appeared after 19 ms (slowest 90). At phone size with 4× CPU slowdown, it opened in 2.5 seconds (slowest 2.9) and a letter took 97 ms (slowest 550). The first number is always the median, without network time. We have not measured real phones or documents with many pictures.',
    },
    {
      question: 'Where are documents saved, and who can open them?',
      answer:
        'In the visitor’s browser until you connect your own server; no document is sent to us. On your server they are JSON in your own database, and your login check decides who may read or change each one. Until you write that check, the example refuses everybody once it is online. Pictures go to an upload address of yours, which has to check for itself who may upload. A [shared link](/docs/pro-share) opens a page of your app without a login, unless you add one there. [Your server and login](/docs/pro-server) shows the code.',
    },
  ],
};
