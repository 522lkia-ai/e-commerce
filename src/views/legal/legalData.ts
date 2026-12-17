// Legal copy ported from terms.html and privacy-policy.html (template text).
export interface LegalBlock { p?: string; ul?: string[] }
export interface LegalSection { id: string; title: string; blocks: LegalBlock[] }
export interface LegalDoc { icon: string; lead: string; gold: string; intro: string; sections: LegalSection[] }

export const legalDocs: Record<"terms" | "privacy", LegalDoc> = {
  "terms": {
    "icon": "ti-file-text",
    "lead": "Terms of",
    "gold": "Service",
    "intro": "These terms govern your use of Dreams POS, the e-commerce point-of-sale and store admin. Please read them before creating an account.",
    "sections": [
      {
        "id": "acceptance-of-terms",
        "title": "Acceptance of terms",
        "blocks": [
          {
            "p": "By creating an account or using Dreams POS you agree to these Terms of Service and our Privacy Policy. If you use the service on behalf of a business, you confirm that you can bind that business to these terms."
          }
        ]
      },
      {
        "id": "your-account",
        "title": "Your account",
        "blocks": [
          {
            "p": "You are responsible for keeping your login details secure and for everything that happens under your account. Give accurate information when you register and keep it up to date."
          },
          {
            "p": "Tell us straight away if you suspect unauthorised access. We may suspend an account to protect it while we investigate."
          }
        ]
      },
      {
        "id": "using-the-service",
        "title": "Using the service",
        "blocks": [
          {
            "p": "You may use Dreams POS to run your own store, take payments, manage stock and serve customers. You agree not to misuse it, which includes:"
          },
          {
            "ul": [
              "Breaking the law or selling prohibited goods",
              "Trying to access other merchants’ data or probe our systems",
              "Uploading malware or content you do not have the right to use",
              "Reselling or sharing access without our written permission"
            ]
          }
        ]
      },
      {
        "id": "plans-billing-and-refunds",
        "title": "Plans, billing and refunds",
        "blocks": [
          {
            "p": "Paid plans renew automatically until cancelled. Prices are shown before you confirm and include applicable taxes unless stated otherwise."
          },
          {
            "p": "You can cancel at any time from your account settings. Cancellation takes effect at the end of the current billing period, and fees already paid are non-refundable except where the law requires otherwise."
          }
        ]
      },
      {
        "id": "your-data-and-content",
        "title": "Your data and content",
        "blocks": [
          {
            "p": "You own the data you put into Dreams POS, including products, orders and customer records. You give us permission to store and process it only to provide the service to you."
          },
          {
            "p": "You are responsible for having the right to collect and use your customers’ data, and for following the privacy laws that apply to your store."
          }
        ]
      },
      {
        "id": "our-intellectual-property",
        "title": "Our intellectual property",
        "blocks": [
          {
            "p": "Dreams POS, including its software, design and branding, belongs to Dreams Technologies and its licensors. You get a limited, non-exclusive, non-transferable right to use it while your account is active."
          }
        ]
      },
      {
        "id": "availability-and-changes",
        "title": "Availability and changes",
        "blocks": [
          {
            "p": "We work hard to keep the service running, but we do not promise it will be uninterrupted or error free. We may improve, change or retire features, and we will give reasonable notice of changes that materially affect you."
          }
        ]
      },
      {
        "id": "termination",
        "title": "Termination",
        "blocks": [
          {
            "p": "You may stop using Dreams POS at any time. We may suspend or end your access if you break these terms, put the service or other merchants at risk, or fail to pay. You can export your data before your account closes."
          }
        ]
      },
      {
        "id": "limitation-of-liability",
        "title": "Limitation of liability",
        "blocks": [
          {
            "p": "To the fullest extent the law allows, Dreams Technologies is not liable for indirect or consequential losses such as lost profit or lost data. Our total liability for any claim is limited to the fees you paid in the 12 months before the claim."
          }
        ]
      },
      {
        "id": "changes-to-these-terms",
        "title": "Changes to these terms",
        "blocks": [
          {
            "p": "We may update these terms from time to time. If a change is significant we will tell you by email or in the app. Continuing to use Dreams POS after a change means you accept the updated terms."
          }
        ]
      },
      {
        "id": "contact-us",
        "title": "Contact us",
        "blocks": [
          {
            "p": "Questions about these terms? Write to legal@dreamspos.example and we will get back to you."
          }
        ]
      }
    ]
  },
  "privacy": {
    "icon": "ti-shield-lock",
    "lead": "Privacy",
    "gold": "Policy",
    "intro": "This policy explains what personal information Dreams POS collects, why we collect it, and the choices you have. We keep it short and plain on purpose.",
    "sections": [
      {
        "id": "information-we-collect",
        "title": "Information we collect",
        "blocks": [
          {
            "p": "We collect only what we need to run the service:"
          },
          {
            "ul": [
              "Account details such as your name, email address and business name",
              "Store data you add, including products, orders, customers and payment records",
              "Usage and device information such as pages visited, browser type and IP address",
              "Messages you send to our support team"
            ]
          }
        ]
      },
      {
        "id": "how-we-use-it",
        "title": "How we use it",
        "blocks": [
          {
            "p": "We use your information to provide and secure Dreams POS, process transactions, send service messages, give support and improve the product. We do not sell your personal information."
          }
        ]
      },
      {
        "id": "who-we-share-it-with",
        "title": "Who we share it with",
        "blocks": [
          {
            "p": "We share information only with trusted providers that help us run the service, such as payment processors, hosting, email delivery and analytics. They may use it only to work for us and must protect it."
          },
          {
            "p": "We may also disclose information when the law requires it or to protect the rights and safety of our users."
          }
        ]
      },
      {
        "id": "cookies-and-similar-tools",
        "title": "Cookies and similar tools",
        "blocks": [
          {
            "p": "We use cookies to keep you signed in, remember your theme and outlet, and understand how the product is used. You can block cookies in your browser, but parts of the service may stop working."
          }
        ]
      },
      {
        "id": "how-long-we-keep-it",
        "title": "How long we keep it",
        "blocks": [
          {
            "p": "We keep your information while your account is active and for a reasonable period afterwards for legal, tax and security reasons. You can ask us to delete your account and data at any time."
          }
        ]
      },
      {
        "id": "keeping-it-secure",
        "title": "Keeping it secure",
        "blocks": [
          {
            "p": "We protect data with encryption in transit and at rest, role-based access, audit logs and regular reviews. No system is perfectly secure, so we also ask you to use strong passwords and turn on two-step verification."
          }
        ]
      },
      {
        "id": "your-rights",
        "title": "Your rights",
        "blocks": [
          {
            "p": "Depending on where you live, you may have the right to access, correct, export or delete your personal information, and to object to or restrict some uses of it. To use these rights, contact us and we will respond within a reasonable time."
          }
        ]
      },
      {
        "id": "your-customers-data",
        "title": "Your customers’ data",
        "blocks": [
          {
            "p": "When you store information about your own customers in Dreams POS, you are the one who decides why it is collected, and we act as your processor. You are responsible for telling your customers how you use their data."
          }
        ]
      },
      {
        "id": "children",
        "title": "Children",
        "blocks": [
          {
            "p": "Dreams POS is for businesses and is not directed at children under 16. We do not knowingly collect their personal information."
          }
        ]
      },
      {
        "id": "changes-to-this-policy",
        "title": "Changes to this policy",
        "blocks": [
          {
            "p": "We may update this policy as the product or the law changes. We will post the new version here and change the date at the top. For significant changes we will also notify you."
          }
        ]
      },
      {
        "id": "contact-us",
        "title": "Contact us",
        "blocks": [
          {
            "p": "Questions or requests about privacy? Write to privacy@dreamspos.example."
          }
        ]
      }
    ]
  }
};
