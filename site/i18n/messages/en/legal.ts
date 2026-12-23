export const legal = {
  updated: 'Last updated: December 23, 2026',
  countVisits: 'Count my visits',
  products: '{product} and {retired}',
  terms: {
    title: 'Terms of Service',
    pageTitle: 'Terms of Service | HeroUI Editor',
    description:
      'Terms for {product} purchases, developer seats, delivery, updates and refunds.',
    sections: [
      {
        id: 'scope',
        title: '1. Scope and independence',
        paragraphs: [
          'These terms apply to paid {product} source packs and the site accounts and purchases used to access them. The free heroui-editor core remains licensed under MIT; these terms do not restrict your rights under that license.',
          'HeroUI Editor is an independent project. It is not affiliated with, endorsed by or sponsored by the HeroUI team. HeroUI and other third-party trademarks belong to their respective owners.',
        ],
      },
      {
        id: 'license',
        title: '2. Purchase and license',
        paragraphs: [
          'A one-time purchase grants a non-exclusive, non-transferable license for one developer seat. Each developer who reads or modifies the {product} source needs a separate seat. You may use it in unlimited own and client products and deployments, including commercial products.',
          'Your purchase includes {product} versions released within 12 months of the purchase date. Versions you receive remain usable perpetually under the license. Versions released after that period are not included. This is not a subscription and nothing renews automatically.',
        ],
      },
      {
        id: 'payment',
        title: '3. Payment',
        paragraphs: [
          'The USD price shown at checkout applies to your purchase. Stripe processes payments; the site and its Worker do not store full card details. You are responsible for applicable taxes, duties and fees charged by your bank.',
          'Prices for future versions or purchases may change. A later price change does not affect a completed purchase.',
        ],
      },
      {
        id: 'delivery',
        title: '4. Delivery and access',
        paragraphs: [
          'Once payment is confirmed, your order and source archive are immediately available in /purchases. You can also use the heroui-editor-pro CLI to sign in, install and update eligible versions, and manage CLI and CI access tokens through your account.',
          'Delivery is electronic. The source pack includes LICENSE-PRO.md or its license statement. If you cannot access your purchase after payment, contact support@tszones.com.',
        ],
      },
      {
        id: 'restrictions',
        title: '5. License restrictions',
        paragraphs: [
          'Do not resell, sublicense or publicly redistribute the source. Do not use it to create derivative templates, boilerplates, component libraries, courses or similar source-distribution products. Do not remove copyright, license or third-party notices.',
          'Third-party dependencies remain subject to their own licenses. If these terms conflict with the license file delivered with the pack, that file controls the license grant.',
        ],
      },
      {
        id: 'refunds',
        title: '6. Refunds',
        paragraphs: [
          'You may request a full refund within 14 days of purchase, without giving a reason. Email support@tszones.com to request it. Refunds are returned through Stripe to the original payment method; arrival time depends on Stripe and your bank.',
          'After a refund, your license ends. You must stop using the {product} source and delete your copies. Access to paid downloads through the site and CLI or CI tokens is withdrawn.',
        ],
      },
      {
        id: 'warranty',
        title: '7. Warranty and liability',
        paragraphs: [
          'The software is provided “as is”, without express or implied warranties, including merchantability, fitness for a particular purpose and non-infringement.',
          'To the maximum extent permitted by law, we are not liable for indirect or consequential losses, and total liability is limited to the amount you actually paid. These terms do not limit consumer rights or liability that cannot legally be limited.',
        ],
      },
      {
        id: 'changes',
        title: '8. Changes to these terms',
        paragraphs: [
          'We may update these terms for future purchases. The version effective when you purchase applies to that purchase. Later terms and prices do not change your rights to delivered versions, unless required by law.',
        ],
      },
      {
        id: 'contact',
        title: '9. Contact',
        paragraphs: [
          'For purchase, license, refund or invoice questions, contact support@tszones.com.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    pageTitle: 'Privacy Policy | HeroUI Editor',
    description:
      'How HeroUI Editor handles accounts, purchases, access tokens, feedback and site analytics, what stays in your browser, and how to ask for deletion.',
    sections: [
      {
        id: 'account-data',
        title: '1. Account data',
        paragraphs: [
          'We store your email address and account profile. If you choose GitHub sign-in, this includes the name, avatar, provider identifiers and authentication information supplied by GitHub. For email registration, your login credential is stored only as a hash.',
          'Session records include expiry and authentication information, IP address and browser user agent, used for sign-in, security and abuse prevention.',
          'We email you to confirm your address, reset your password or change your email. Each link works once; we store only its hash, its purpose, the address and its times. To limit how many emails are sent, we also store the time and keyed hashes of the recipient and visitor address.',
        ],
      },
      {
        id: 'purchase-data',
        title: '2. Purchases and access tokens',
        paragraphs: [
          'We keep order IDs, product and terms versions, listed and actually paid amounts, currency, timestamps, payment status, Stripe Checkout session and PaymentIntent identifiers, and refund and dispute records. Stripe handles card details. We do not store card numbers or full card details.',
          'For CLI and CI access tokens, we store the name, type, creation time, last-use time and revocation time. Only a SHA-256 hash of each token is stored on the server; the plaintext is returned once when created. Device authorization uses a temporary hashed device secret and a short-lived approval code. Download records link the account, token, version and time.',
        ],
      },
      {
        id: 'feedback',
        title: '3. Feedback and support',
        paragraphs: [
          'The feedback form collects your message, required email address and any images you choose to upload. Feedback is stored in our internal feedback and ERP system; uploaded images are stored in Cloudflare R2. We also keep support email correspondence.',
        ],
      },
      {
        id: 'editor-content',
        title: '4. Editor content',
        paragraphs: [
          'The editor runs in your browser. Normal local editing does not send us your document text, card content or project source. Text and images you voluntarily submit in feedback or support are exceptions.',
          'If you choose hosted image uploads, those images are sent to Cloudflare R2 and are available through public image URLs. If you use the email-template export, its subject, preheader and body are sent to our Worker to generate the export; that endpoint does not save the content. These actions are separate from local editing.',
        ],
      },
      {
        id: 'purposes',
        title: '5. How we use data',
        paragraphs: [
          'We use data to provide accounts, checkout, downloads, licensing and updates; handle refunds and disputes; provide support; prevent abuse and protect security; and understand page use to improve the product. We do not sell personal data.',
        ],
      },
      {
        id: 'processors',
        title: '6. Service providers',
        paragraphs: [
          'Cloudflare provides hosting, D1 database storage, R2 file storage, Email Routing and delivery of account emails. Stripe processes payments, refunds and disputes. GitHub processes sign-in only if you choose GitHub login. Our internal feedback and ERP system and email services process feedback and support correspondence.',
          'Data is processed only as needed to provide these services or for other lawful purposes.',
        ],
      },
      {
        id: 'analytics',
        title: '7. Site statistics',
        paragraphs: [
          'We run our own copy of Umami at umami.tszones.com to see how the site is used. It is not used for advertising or cross-site tracking and sets no cookies.',
          'When you open a page we record the page, the referring site, country or region, browser, operating system, device type, screen size, language and time. We also record that these actions happened: typing in an editor, copying an install command or code, opening the trial, opening the payment page, following our GitHub or npm links, and an error on the page.',
          'The statistics hold nothing you write or copy, no email address and no IP address. Parameters are removed from page addresses first, except the utm parameters of links we post. To tell visitors apart, Umami works out an anonymous number from the IP address and browser details, and stores only that number.',
          'These records are not deleted automatically at present. Turn off the switch below to leave this browser out. The choice is kept in your browser in localStorage.',
        ],
      },
      {
        id: 'retention',
        title: '8. Storage and retention',
        paragraphs: [
          'Account data is kept until account deletion. Order, payment and refund records are kept as needed for fulfillment, re-downloads, accounting, tax and disputes. Some records may need to remain after account deletion for legal obligations or disputes.',
          'Feedback and support emails are kept as needed to handle them; you may request deletion of support emails. Token records are handled according to their active or revoked status and account deletion. Device authorization records have an expiry; expiry prevents their further use. Account email links expire after 30 minutes or one day, and expired records are removed after about 30 days. Records that limit emails are removed after about two days.',
        ],
      },
      {
        id: 'storage',
        title: '9. Cookies and browser storage',
        paragraphs: [
          'The site uses session cookies necessary for authentication. Language, theme and demo-draft preferences are saved in your browser’s localStorage, not for advertising. An account link you open, and the page to return to after it, are kept in your browser until they are used. We do not use advertising or tracking cookies. Stripe and GitHub handle their own cookies when you use their payment or sign-in pages.',
        ],
      },
      {
        id: 'rights',
        title: '10. Your rights',
        paragraphs: [
          'Email support@tszones.com to request access to, correction of or deletion of your data, to ask about an invoice, or to raise a privacy question. We may need to verify your email before acting on a request.',
          'Deleting your account removes access to purchases, downloads and tokens. Order records needed by law or for disputes may be retained.',
        ],
      },
      {
        id: 'security',
        title: '11. Security',
        paragraphs: [
          'We use access controls, hashed passwords and access tokens, and encrypted connections to protect data. No storage or transmission system can guarantee absolute security. Keep your account credentials and CLI or CI tokens private.',
        ],
      },
      {
        id: 'children',
        title: '12. Children',
        paragraphs: [
          'This service is not directed at children, and we do not knowingly collect their personal data. Contact support@tszones.com if you believe a child has provided personal data.',
        ],
      },
      {
        id: 'policy-changes',
        title: '13. Policy updates and contact',
        paragraphs: [
          'We may update this policy as the service or its data practices change. The latest version and its update date are shown on this page. For questions, contact support@tszones.com.',
        ],
      },
    ],
  },
};
