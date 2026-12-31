/**
 * Legal documents shown at /terms/ and /privacy-policy/.
 * Text is copied from the owner's Word documents. To change the wording, edit it here.
 */
export type LegalBlock = { text: string; bold?: boolean } | { list: { lead?: string; text: string }[] };

export interface LegalDoc {
  title: string;
  href: string;
  effective?: string;
  intro: string[];
  sections: { title: string; blocks: LegalBlock[] }[];
  /** show the business address, phone, email and website after the last section */
  showContact?: boolean;
}

export const TERMS: LegalDoc = {
  title: "Terms of Service",
  href: "/terms/",
  effective: "December 2026",
  showContact: true,
  intro: [
    "These Terms of Service (“Terms”) govern use of Salem Golf Zone’s website, reservations, indoor golf simulator bays, equipment, and related services. By agreeing to these Terms when booking or participating, you agree to the applicable provisions below. Any additional reservation conditions disclosed and accepted before purchase also apply. These Terms do not limit rights that cannot lawfully be waived."
  ],
  sections: [
    {
      title: "Reservations and Simulator Sessions",
      blocks: [
        {
          text: "Salem Golf Zone offers two simulator bays, with reservations in one-hour time slots. Reservations are subject to availability and confirmation. Walk-ins may be accommodated when a bay is available. The booking customer is responsible for providing accurate contact information, selecting the requested date and time, and confirming the number of players. The maximum number of players and spectators permitted in each bay must comply with posted capacity and safety requirements."
        },
        {
          text: "Please arrive in time to check in, complete the required participation agreement, and receive safety instructions. A late arrival does not automatically extend a reservation beyond its scheduled end time. Extensions are subject to availability, staff approval, and any disclosed additional charge. Customers must vacate the bay at the scheduled end time so subsequent reservations can begin."
        }
      ]
    },
    {
      title: "Pricing, Payments, and Booking Confirmation",
      blocks: [
        {
          text: "Rates, applicable taxes, and any required fees are disclosed before a customer commits to a reservation or purchase. Payment may be accepted in person or through an electronic payment or booking provider if those options are offered. A booking is confirmed when accepted by Salem Golf Zone or its reservation system. Deposits or advance payment requirements, if offered, will be disclosed before payment."
        }
      ]
    },
    {
      title: "Cancellations, Rescheduling, and Refunds",
      blocks: [
        {
          text: "Cancellation and rescheduling conditions, including notice deadlines and any applicable no-show charges or nonrefundable deposits, will be disclosed before the reservation is confirmed. Please contact us promptly if you need to cancel or change a booking. Rescheduling is subject to availability. If Salem Golf Zone cannot provide a reserved session due to a closure or equipment issue, we will work with the customer to offer a reasonable rescheduling option, credit, or refund as appropriate and required by law. No undisclosed cancellation fee is created by these Terms."
        }
      ]
    },
    {
      title: "Participation Agreement and Minors",
      blocks: [
        {
          text: "Each player must have a signed Participant Risk Acknowledgment & Safety Agreement before play. The individual who makes or pays for a group reservation cannot sign on behalf of other adult participants. A parent or legal guardian must authorize a minor’s participation and ensure appropriate adult supervision. Staff may refuse or stop play if a participant has not completed the required agreement, cannot participate safely, or fails to follow facility rules. A signed agreement does not replace the facility’s obligation to exercise required care."
        }
      ]
    },
    {
      title: "Facility and Safety Rules",
      blocks: [
        {
          text: "All participants and spectators must follow staff instructions, posted rules, and these safety requirements:"
        },
        {
          list: [
            {
              text: "Only one player may swing or hit a ball at a time. All others must stay outside the swing and hitting area."
            },
            {
              text: "Check the area before swinging. Hit only from the designated hitting area toward the screen. Retrieve balls only after swinging has stopped."
            },
            {
              text: "Use suitable clubs and approved balls and equipment. Do not strike fixtures with clubs or tamper with simulator equipment."
            },
            {
              text: "Keep bags, drinks, and other trip hazards away from the hitting area. Do not engage in horseplay or play while impaired."
            },
            {
              text: "Ensure appropriate adult supervision of minors. Promptly report injuries, damaged equipment, or unsafe conditions to staff."
            }
          ]
        },
        {
          text: "Staff may stop play or remove individuals for unsafe, abusive, disruptive, unlawful, or damaging conduct. Any treatment of remaining reservation fees will be subject to the conditions disclosed before booking and applicable law."
        }
      ]
    },
    {
      title: "Assumption of Risk and Limited Liability",
      blocks: [
        {
          text: "Indoor golf involves physical activity and risks, including being struck by clubs, balls, ricochets or equipment; slips, trips and falls; strains or other injuries from swinging; and injuries caused by other participants. Participants acknowledge and voluntarily accept risks that they actually understand and choose to incur."
        },
        {
          text: "To the extent permitted by Virginia law, Salem Golf Zone is not liable for injury, loss, or damage arising solely from risks knowingly and voluntarily assumed by the participant, the participant’s own unsafe conduct, or the acts of other participants not attributable to Salem Golf Zone. This does not release Salem Golf Zone from liability for its own negligence or waive rights that cannot lawfully be waived.",
          bold: true
        }
      ]
    },
    {
      title: "Equipment Damage and Personal Belongings",
      blocks: [
        {
          text: "Customers must use the simulator, clubs, screens, sensors, furnishings, and other equipment responsibly. A participant may be responsible for reasonable, documented repair or replacement costs to the extent damage is caused by intentional misconduct, negligent misuse, or violations of safety rules, subject to applicable law. Ordinary wear and damage not attributable to the participant are excluded. Customers should safeguard their personal belongings and promptly report lost items or damage."
        }
      ]
    },
    {
      title: "Simulator Performance and Service Interruptions",
      blocks: [
        {
          text: "Simulator operation depends on software, hardware, sensors, and other technology. Shot measurements, scoring, course simulations, and other performance data are estimates and may differ from outdoor golf results. Equipment or service interruptions may require staff assistance, session changes, or temporary closure of a bay. Our cancellation and refund provisions apply where a reserved session cannot be provided. Nothing in these Terms excludes consumer remedies or warranties that cannot lawfully be excluded."
        }
      ]
    },
    {
      title: "Optional Services, Promotions, and Third-Party Platforms",
      blocks: [
        {
          text: "If memberships, packages, gift cards, leagues, events, merchandise, or other optional services are offered, their specific terms, eligibility, pricing, and any expiration or redemption conditions will be disclosed when offered and are subject to applicable law. Third-party booking, payment, or simulator services may have separate terms and privacy policies."
        }
      ]
    },
    {
      title: "Website Use and Intellectual Property",
      blocks: [
        {
          text: "You may use our website for legitimate information and booking purposes. Unauthorized access, fraudulent transactions, interference, harassment, or unauthorized commercial use of protected website content is prohibited. Website text, branding, and other protected materials belong to Salem Golf Zone or its licensors as applicable. We aim to maintain accurate and available information but cannot guarantee that every page or booking tool will be uninterrupted or error-free."
        }
      ]
    },
    {
      title: "Privacy, Governing Law, and Updates",
      blocks: [
        {
          text: "Our Privacy Policy explains how we handle personal information. These Terms are governed by the laws of the Commonwealth of Virginia, subject to mandatory consumer protections. We may update these Terms prospectively and post the revised version and effective date on our website. We will not change an existing agreement without any consent required by law. If a provision is unenforceable, the remaining provisions apply to the extent permitted by law."
        }
      ]
    },
    {
      title: "Contact Us",
      blocks: [
        {
          text: "For reservations, cancellations, questions, or concerns about these Terms, contact:"
        }
      ]
    }
  ]
};

export const PRIVACY: LegalDoc = {
  title: "Privacy Policy",
  href: "/privacy-policy/",
  effective: "December 2026",
  showContact: true,
  intro: [
    "Salem Golf Zone (“we,” “us,” or “our”) respects your privacy. This Privacy Policy explains how we collect, use, share, and protect personal information when you visit our website or indoor golf facility, reserve a simulator bay, sign participation documents, make a payment, or contact us."
  ],
  sections: [
    {
      title: "Information We Collect",
      blocks: [
        {
          text: "Depending on the services and features you use, we may collect:"
        },
        {
          list: [
            {
              lead: "Contact and reservation information.",
              text: "Your name, phone number, email address, reservation date and time, bay number, number of players, and other information you provide."
            },
            {
              lead: "Participation and facility records.",
              text: "Check-in and check-out times, signed risk acknowledgment and safety agreements, participant or parent/guardian details, and documentation of accidents, injuries, equipment damage, or safety incidents when necessary."
            },
            {
              lead: "Transaction information.",
              text: "Amounts paid, payment method, reservation or receipt details, and refund or cancellation records."
            },
            {
              lead: "Simulator information.",
              text: "If supported and enabled, player profiles, game or session results, shot statistics, and swing images or video generated by the simulator."
            },
            {
              lead: "Website and communications information.",
              text: "Messages, inquiries, preferences, IP address, browser and device information, pages visited, and interactions with our website."
            }
          ]
        },
        {
          text: "We may receive information directly from you, from website technologies, or from booking, payment, simulator, and other service providers. Please do not send sensitive information or payment card details through ordinary contact forms or unsecured messages."
        }
      ]
    },
    {
      title: "How We Use Information",
      blocks: [
        {
          list: [
            {
              lead: "Reservations and customer service.",
              text: "Manage bookings, assign bays, send confirmations, respond to inquiries, and communicate changes."
            },
            {
              lead: "Business and facility operations.",
              text: "Maintain check-in records, process payments and refunds, manage signed agreements, and operate simulator systems."
            },
            {
              lead: "Safety and security.",
              text: "Supervise safe facility use, investigate incidents and damage, prevent fraud, and protect our customers, staff, and property."
            },
            {
              lead: "Website and marketing.",
              text: "Improve services and website functionality, measure advertising, and send promotional communications where permitted."
            },
            {
              lead: "Legal and administrative purposes.",
              text: "Maintain records, communicate with insurers or advisers, resolve disputes, and comply with legal obligations."
            }
          ]
        }
      ]
    },
    {
      title: "Reservations, Payments, and Simulator Services",
      blocks: [
        {
          text: "If online booking, payment links, or electronic checkout are available, we may use third-party reservation and payment providers. Payment card information may be processed by those providers under their own privacy practices. We may receive booking details, transaction confirmations, and limited payment information needed to manage the reservation or refund."
        },
        {
          text: "Simulator systems may offer optional player profiles, saved results, swing analysis, or other interactive features. If you choose to use these features, the simulator provider may collect information under its own terms and privacy policy. We may use information made available to us to operate the session or provide requested services."
        }
      ]
    },
    {
      title: "Cookies, Analytics, and Advertising",
      blocks: [
        {
          text: "Our website may use cookies, pixels, and similar technologies to support functionality, remember preferences, measure website performance, and understand visitor activity. If analytics or advertising tools are enabled, they may also help us measure campaigns or show relevant advertisements. You can manage cookies through browser settings, any available cookie preference tool, and relevant advertising platforms. We will provide required consent and opt-out options where applicable."
        }
      ]
    },
    {
      title: "Facility Cameras, Photos, and Video",
      blocks: [
        {
          text: "If security cameras are installed, they may be used in designated areas for safety, security, or incident investigation, with notices and other safeguards as required by law. Golf simulators may also capture swing images or video when enabled as part of a session. We handle such information for the purposes for which it is collected and will obtain permission where required before using identifiable customer images or private recordings for promotional purposes."
        }
      ]
    },
    {
      title: "Sharing Your Information",
      blocks: [
        {
          text: "We may share relevant information as necessary with:"
        },
        {
          list: [
            {
              lead: "Service providers.",
              text: "Website hosts and developers, booking and payment processors, simulator vendors, communications providers, technical support, and marketing service providers where used."
            },
            {
              lead: "Professional or legal recipients.",
              text: "Insurers, accountants, attorneys, emergency responders, or government authorities as appropriate to investigate incidents, protect safety, comply with law, or resolve claims."
            },
            {
              lead: "Business successors.",
              text: "Parties involved in a business transfer, subject to applicable safeguards."
            }
          ]
        },
        {
          text: "We do not sell personal information for monetary compensation. If advertising technologies qualify as a sale, sharing, or targeted advertising under applicable privacy law, we will provide the required disclosures and opt-out choices."
        }
      ]
    },
    {
      title: "Marketing Communications",
      blocks: [
        {
          text: "We may send promotional communications where permitted by law and with consent when required. You may opt out of marketing emails using the unsubscribe instructions or by contacting us. If promotional text messaging is offered, you may opt out using the stated instructions, such as replying STOP. Necessary reservation, payment, and service messages may still be sent."
        }
      ]
    },
    {
      title: "Data Retention and Security",
      blocks: [
        {
          text: "We retain information as reasonably necessary for reservations, participation records, payments, customer service, safety, incident investigations, legal obligations, and dispute resolution. We use reasonable administrative, physical, and technical safeguards, but no method of transmission or storage is completely secure."
        }
      ]
    },
    {
      title: "Your Privacy Choices and Rights",
      blocks: [
        {
          text: "You may contact us to request access to, correction of, or deletion of personal information. Depending on applicable law, you may also have rights to obtain a portable copy of your information and opt out of sales of personal data, targeted advertising, or certain profiling. We may verify your identity before responding, retain information where legally permitted or required, and provide applicable appeal instructions. We will not unlawfully discriminate against you for exercising applicable privacy rights."
        }
      ]
    },
    {
      title: "Children’s Privacy",
      blocks: [
        {
          text: "Our website is not directed to children under 13. We do not knowingly collect their personal information online without legally required parental consent. We may collect limited information about minors from parents or guardians to administer participation, supervision, and safety. Please contact us if you believe a child has provided information inappropriately."
        }
      ]
    },
    {
      title: "Third-Party Services and Policy Updates",
      blocks: [
        {
          text: "Third-party booking platforms, maps, social media, payment services, and simulator applications are governed by their own privacy policies. We may update this Policy as our services or legal requirements change and will post the revised version and effective date, with additional notice or consent where required."
        }
      ]
    },
    {
      title: "Contact Us",
      blocks: [
        {
          text: "For privacy inquiries or requests, contact the business using the details below:"
        }
      ]
    }
  ]
};

export const LEGAL_DOCS = [TERMS, PRIVACY];
