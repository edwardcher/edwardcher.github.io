(function(root){const catalog={
  "schema": "keyunfold.catalog.v3",
  "release": "0.5.0-alpha.1",
  "sources": [
    {
      "id": "piv",
      "title": "NIST SP 800-73-5 Part 2 — PIV card command interface (July 2024)",
      "url": "https://csrc.nist.gov/pubs/sp/800/73/pt2/5/final",
      "scope": "PIV logical interface, application commands and retrieval; not universal card administration."
    },
    {
      "id": "pivdata",
      "title": "NIST SP 800-73-5 Part 1 — PIV data model (July 2024)",
      "url": "https://csrc.nist.gov/pubs/sp/800/73/pt1/5/final",
      "scope": "PIV application identifier, data objects and access rules."
    },
    {
      "id": "uicc",
      "title": "ETSI TS 102 221 v18.4.0 (May 2026)",
      "url": "https://www.etsi.org/deliver/etsi_ts/102200_102299/102221/18.04.00_60/ts_102221v180400p.pdf",
      "scope": "UICC terminal interface and file/application model."
    },
    {
      "id": "usim",
      "title": "3GPP TS 31.102 — USIM application",
      "url": "https://portal.3gpp.org/desktopmodules/Specifications/SpecificationDetails.aspx?specificationId=1803",
      "scope": "USIM application scope, not operator authorization."
    },
    {
      "id": "esim",
      "title": "GSMA — The three eSIM architectures",
      "url": "https://www.gsma.com/solutions-and-impact/technologies/esim/wp-content/uploads/2024/07/A-guide-to-eSIM-Architectures.pdf",
      "scope": "Remote profile provisioning ecosystem; architecture primer."
    },
    {
      "id": "emv",
      "title": "EMVCo — EMV Contact Chip",
      "url": "https://www.emvco.com/emv-technologies/emv-contact-chip/",
      "scope": "Payment chip purpose, transaction-specific cryptographic evidence and acceptance."
    },
    {
      "id": "emvContactless",
      "title": "EMVCo — EMV Contactless Chip",
      "url": "https://www.emvco.com/emv-technologies/emv-contactless-chip/",
      "scope": "Contactless payment ecosystem, not permission to interact with live payment cards."
    },
    {
      "id": "ctap",
      "title": "FIDO CTAP 2.2 Proposed Standard (14 July 2025), section 6.4",
      "url": "https://fidoalliance.org/specs/fido-v2.2-ps-20250714/fido-client-to-authenticator-protocol-v2.2-ps-20250714.html",
      "scope": "GetInfo capability declaration; not attestation or registration."
    },
    {
      "id": "eudi",
      "title": "European Digital Identity Wallet Architecture and Reference Framework v2.7.1",
      "url": "https://eudi.dev/2.7.1/architecture-and-reference-framework-main/",
      "scope": "PID, attestation provider, wallet user, relying party roles; architecture only, not legal advice."
    },
    {
      "id": "vc",
      "title": "W3C Verifiable Credentials Data Model v2.0",
      "url": "https://www.w3.org/TR/vc-data-model-2.0/",
      "scope": "Issuer, holder, verifier, claims and proof vocabulary."
    },
    {
      "id": "mldsa",
      "title": "NIST FIPS 204 — ML-DSA",
      "url": "https://csrc.nist.gov/pubs/fips/204/final",
      "scope": "Post-quantum digital signatures; no assertion that a card implements it."
    },
    {
      "id": "mlkem",
      "title": "NIST FIPS 203 — ML-KEM",
      "url": "https://csrc.nist.gov/pubs/fips/203/final",
      "scope": "Post-quantum key encapsulation, distinct from signing."
    },
    {
      "id": "pivpqc",
      "title": "NIST — PQC overview for the PIV standards (working draft, June 2026)",
      "url": "https://pages.nist.gov/piv-standards/pqc-overview",
      "scope": "Working gap analysis. Not a published standard."
    },
    {
      "id": "eutl",
      "title": "European Commission — EU trusted lists",
      "url": "https://digital-strategy.ec.europa.eu/en/policies/eu-trusted-lists",
      "scope": "Signed national lists of qualified trust service providers. Not a statement about this lab's issuer."
    },
    {
      "id": "pace",
      "title": "BSI TR-03110 — PACE and eIDAS token security mechanisms",
      "url": "https://www.bsi.bund.de/dok/TR-03110-en",
      "scope": "Password-based secure channel used by some electronic identity documents."
    },
    {
      "id": "pcsc",
      "title": "Microsoft Learn — PC/SC interface, ATR for contactless cards",
      "url": "https://learn.microsoft.com/en-us/windows-hardware/drivers/nfc/pc-sc-interface",
      "scope": "Shows that the reader side builds the ATR reported for a contactless card."
    },
    {
      "id": "pacs",
      "title": "NIST SP 800-116 Rev. 1 — PIV credentials in facility access (June 2018)",
      "url": "https://csrc.nist.gov/pubs/sp/800/116/r1/final",
      "scope": "Risk-based door authentication for US federal PIV cards. Section 3.7: a copied card can pass a number check, but not a card key check."
    }
  ],
  "applications": {
    "passkey": {
      "aid": "F04B554C414205",
      "label": "Passkey application"
    },
    "workforce": {
      "aid": "F04B554C414201",
      "label": "Workforce identity application"
    },
    "subscriber": {
      "aid": "F04B554C414202",
      "label": "Subscriber application"
    },
    "payment": {
      "aid": "F04B554C414203",
      "label": "Payment application"
    },
    "public-service": {
      "aid": "F04B554C414204",
      "label": "Public-service application"
    },
    "access": {
      "aid": "F04B554C414206",
      "label": "Door access application"
    }
  },
  "needs": [
    {
      "id": "door",
      "ask": "Open doors by card number",
      "why": "Staff hold a card to a reader, and the access system looks up its number.",
      "requirements": [
        {
          "id": "number",
          "label": "It gives the door a number",
          "finding": "door-number",
          "present": true,
          "next": {
            "no": "Ask the supplier which number format it sends.",
            "unknown": "Try one at a door reader, or ask the supplier whether it works with yours."
          }
        }
      ],
      "supported": "Try a sample at one reader of each type you have.",
      "confirm": [
        "Your readers accept this card and number format.",
        "A copied card opening these doors is a risk you accept.",
        "Lost cards are cancelled quickly, at every site.",
        "No two cards share a number."
      ],
      "alternative": "For doors that matter more, change those readers and cards first. The rest can wait.",
      "sources": [
        "pacs"
      ]
    },
    {
      "id": "door-key",
      "ask": "Open doors only for the genuine card",
      "why": "A copied card must not open the door.",
      "requirements": [
        {
          "id": "number",
          "label": "It gives the door a number",
          "finding": "door-number",
          "present": true,
          "next": {
            "no": "Ask the supplier which number format it sends.",
            "unknown": "Ask the supplier whether it has a door application, and which readers support it."
          }
        },
        {
          "id": "proof",
          "label": "It proves it is not a copy",
          "finding": "door-proof",
          "present": true,
          "status": [
            "Verified"
          ],
          "next": {
            "no": "The key check failed. Do not rely on this card.",
            "unknown": "Ask the supplier for a sample and a reader that checks its key.",
            "never": "Choose a card that proves a key, and readers that check it. This one can only send a number."
          },
          "gap": "setup",
          "gapOnly": [
            "Not enrolled"
          ]
        }
      ],
      "supported": "Pilot it at one door, and confirm that a card without the key is refused.",
      "confirm": [
        "Your readers check the key. They do not only read the number.",
        "The link from reader to controller is protected too.",
        "You know who holds the card keys, and you can change supplier.",
        "Lost cards are cancelled quickly. The key proves the card, not the person."
      ],
      "alternative": "If only a few doors matter, protect those first. A PIN pad at the door adds a second check without new cards.",
      "sources": [
        "pacs",
        "piv"
      ]
    },
    {
      "id": "workstation",
      "ask": "Sign in or approve with a certificate",
      "why": "Staff use one card to sign in to managed computers and approve sensitive actions.",
      "requirements": [
        {
          "id": "application",
          "label": "The workforce application answers",
          "finding": "workforce",
          "present": true,
          "next": {
            "no": "Ask the supplier whether it can be installed on cards already issued. If not, this needs a different card.",
            "unknown": "Identify the card from its supplier or issuer before spending more time on it."
          }
        },
        {
          "id": "algorithm",
          "label": "It declares a signing algorithm you accept",
          "finding": "algorithms",
          "includes": [
            "EC-P256",
            "EC-P384",
            "RSA-2048"
          ],
          "next": {
            "no": "Ask the supplier which algorithms this application version supports.",
            "unknown": "Read the declared algorithms."
          }
        },
        {
          "id": "credential",
          "label": "A credential is enrolled",
          "finding": "credential",
          "present": true,
          "next": {
            "no": "Ask the card issuer to enrol one spare card, then assess it again.",
            "unknown": "Read the enrolled credential."
          },
          "gap": "setup"
        },
        {
          "id": "possession",
          "label": "The card proves it holds the key",
          "finding": "possession",
          "present": true,
          "status": [
            "Verified"
          ],
          "next": {
            "no": "The key check failed. Do not rely on this card.",
            "unknown": "Challenge the card to sign something new."
          }
        }
      ],
      "supported": "Run a small pilot with your own computers and certificate authority.",
      "confirm": [
        "The credential comes from an issuer you trust and has not been revoked.",
        "A PIN protects the key, and someone owns resets.",
        "Your computers and applications work with this card.",
        "You have the authority to enrol and renew it."
      ],
      "alternative": "If staff only sign in to web and cloud services, passkeys can do it without running a certificate authority.",
      "sources": [
        "piv"
      ]
    },
    {
      "id": "passkey",
      "ask": "Sign in without passwords",
      "why": "Staff use a passkey that a phishing site cannot reuse.",
      "requirements": [
        {
          "id": "application",
          "label": "A passkey application answers",
          "finding": "passkey",
          "present": true,
          "next": {
            "no": "This card cannot do it as it stands. Ask the supplier whether a FIDO2 application can be added. Otherwise plan for a different authenticator.",
            "unknown": "Identify the credential from its supplier first."
          }
        },
        {
          "id": "version",
          "label": "It declares FIDO2",
          "finding": "passkey",
          "includes": [
            "FIDO_2_0",
            "FIDO_2_1",
            "FIDO_2_2"
          ],
          "next": {
            "no": "Ask for an authenticator that declares FIDO2.",
            "unknown": "Read its declared versions."
          }
        },
        {
          "id": "verification",
          "label": "It can confirm who is using it",
          "finding": "verification",
          "present": true,
          "next": {
            "no": "Set a PIN when you give the key to its user, then read it again.",
            "unknown": "Check whether a PIN or biometric is set up.",
            "never": "Choose a key that supports a PIN or biometric. This one cannot confirm its user."
          },
          "gap": "setup",
          "gapOnly": [
            "Supported, not set up"
          ]
        },
        {
          "id": "registration",
          "label": "It creates a passkey and proves it",
          "finding": "registration",
          "present": true,
          "status": [
            "Verified"
          ],
          "next": {
            "no": "Registration failed. Do not issue this key.",
            "unknown": "Register it with a test account in your identity provider."
          }
        }
      ],
      "supported": "Run a small pilot, and practise losing a key.",
      "confirm": [
        "Your identity provider accepts FIDO2 passkeys from this kind of authenticator.",
        "Your policy says whether you need proof of the exact model.",
        "Staff have a safe way back in when they lose it."
      ],
      "alternative": "If staff always use the same managed devices, the passkey built into each device may avoid a card altogether.",
      "sources": [
        "ctap"
      ]
    },
    {
      "id": "post-quantum",
      "ask": "Keep it through the post-quantum change",
      "why": "You want to know whether today's cards will outlast today's algorithms.",
      "requirements": [
        {
          "id": "signature",
          "label": "It declares a post-quantum signature",
          "finding": "algorithms",
          "includes": [
            "ML-DSA-44",
            "ML-DSA-65",
            "ML-DSA-87"
          ],
          "next": {
            "no": "Ask the supplier whether issued cards can be updated, or must be replaced. Get the answer in writing.",
            "unknown": "Ask the supplier which algorithms it supports, and whether issued cards can be updated."
          }
        },
        {
          "id": "demonstration",
          "label": "It signs with that algorithm",
          "finding": "post-quantum-signature",
          "present": true,
          "status": [
            "Verified"
          ],
          "next": {
            "no": "The check failed. Do not rely on the declaration.",
            "unknown": "Ask the supplier for a test card, and check a signature from it."
          }
        }
      ],
      "supported": "Test it with your certificate authority and applications.",
      "confirm": [
        "Your computers, certificate authority and applications can use the new signatures.",
        "Encryption is covered separately. It needs ML-KEM, not ML-DSA.",
        "The card has room and speed for larger keys and signatures."
      ],
      "alternative": "Do encryption first. Recorded traffic can be decrypted later, but a sign-in that is already over cannot be forged later. NIST's 2026 PIV working drafts expect old and new credentials to coexist, so replacing cards first may gain nothing.",
      "sources": [
        "pivpqc",
        "mldsa",
        "mlkem"
      ]
    },
    {
      "id": "network",
      "ask": "Connect a device to a mobile network",
      "why": "A device needs an identity that an operator will accept.",
      "requirements": [
        {
          "id": "application",
          "label": "The subscriber application answers",
          "finding": "subscriber",
          "present": true,
          "next": {
            "no": "This is not a subscriber module this lab recognises. Ask the operator.",
            "unknown": "Select the subscriber application."
          }
        },
        {
          "id": "profile",
          "label": "A network profile is present",
          "finding": "profile",
          "present": true,
          "next": {
            "no": "Ask the operator to provision a profile.",
            "unknown": "Read the profile."
          },
          "gap": "setup"
        },
        {
          "id": "authentication",
          "label": "It authenticates to the network",
          "finding": "network-authentication",
          "present": true,
          "status": [
            "Verified"
          ],
          "next": {
            "no": "Ask the operator why authentication failed.",
            "unknown": "Ask the operator for a test profile and try it on their network."
          }
        }
      ],
      "supported": "Test coverage and lifecycle with the operator.",
      "confirm": [
        "The subscription is active and allowed for this device.",
        "You know whether profiles are changed by swapping the module or remotely.",
        "Someone owns the profile when the device is sold or retired."
      ],
      "alternative": "If devices stay on one site, private wireless or a wired link may remove the need for a subscription.",
      "sources": [
        "uicc",
        "usim",
        "esim"
      ]
    },
    {
      "id": "payment",
      "ask": "Accept it as payment",
      "why": "A merchant needs a transaction that the issuer will honour.",
      "requirements": [
        {
          "id": "application",
          "label": "The payment application answers",
          "finding": "payment",
          "present": true,
          "next": {
            "no": "This is not a payment card this lab recognises.",
            "unknown": "Select the payment application."
          }
        },
        {
          "id": "record",
          "label": "It provides its public record",
          "finding": "record",
          "present": true,
          "next": {
            "no": "The card has no readable record. Check it with an approved test tool.",
            "unknown": "Read the public record."
          }
        },
        {
          "id": "cryptogram",
          "label": "It produces a cryptogram for this transaction",
          "finding": "cryptogram",
          "present": true,
          "status": [
            "Verified"
          ],
          "next": {
            "no": "The issuer would decline this.",
            "unknown": "Use approved test cards and a certified terminal. Reading more data will not answer this."
          }
        }
      ],
      "supported": "Run your acquirer's certification tests.",
      "confirm": [
        "Your terminal and its software are approved.",
        "Your acquirer supports this card scheme.",
        "The issuer authorises the transaction."
      ],
      "alternative": "For online sales, a payment provider's hosted checkout avoids handling card data yourself.",
      "sources": [
        "emv",
        "emvContactless"
      ]
    },
    {
      "id": "service",
      "ask": "Accept it for a public service",
      "why": "A service must know that a claim is true, and ask for no more than it needs.",
      "requirements": [
        {
          "id": "application",
          "label": "The identity application answers",
          "finding": "public-service",
          "present": true,
          "next": {
            "no": "This card is not one the service recognises.",
            "unknown": "Select the identity application."
          }
        },
        {
          "id": "claim",
          "label": "It says what kind of claim it holds",
          "finding": "schema",
          "present": true,
          "next": {
            "no": "Ask for a different credential.",
            "unknown": "Read the claim type."
          }
        },
        {
          "id": "proof",
          "label": "A trusted issuer signed the claim",
          "finding": "issuer-signature",
          "present": true,
          "status": [
            "Verified"
          ],
          "next": {
            "no": "Refuse the claim.",
            "unknown": "Get the scheme's trust list and validation rules. The issuer name on the card is not enough."
          }
        }
      ],
      "supported": "Test it against the scheme's conformance service.",
      "confirm": [
        "It is the kind of claim this service needs.",
        "The scheme is recognised for your service and country.",
        "The credential is current and has not been revoked.",
        "You have a lawful reason to read each attribute."
      ],
      "alternative": "If you only need to know one fact, such as age, a digital wallet may let the person share just that.",
      "sources": [
        "eudi",
        "vc"
      ]
    },
    {
      "id": "claim",
      "ask": "Rely on it as evidence",
      "why": "You want to act on a claim without phoning the issuer.",
      "requirements": [
        {
          "id": "content",
          "label": "It states a claim",
          "finding": "claim",
          "present": true,
          "next": {
            "no": "Ask for a different credential.",
            "unknown": "Read the claim."
          }
        },
        {
          "id": "proof",
          "label": "The issuer's signature checks out",
          "finding": "proof",
          "present": true,
          "next": {
            "no": "Ask the holder for a signed credential from the issuer. Do not act on this one.",
            "unknown": "Verify the signature against the issuer's published key."
          },
          "status": [
            "Verified"
          ]
        }
      ],
      "supported": "Check that this issuer may make this claim, then act on it.",
      "confirm": [
        "It is the claim you need, and no more.",
        "You trust this issuer to make this claim.",
        "It belongs to the person presenting it.",
        "It is current and has not been withdrawn."
      ],
      "alternative": "For a rare or high-value decision, asking the issuer directly may be simpler and stronger.",
      "sources": [
        "vc",
        "eudi"
      ]
    }
  ],
  "order": {
    "rules": "keyunfold.rules.v2",
    "decision": "keyunfold.decision.v2",
    "today": [
      {
        "id": "number",
        "label": "Cards that send a number",
        "hint": "Most proximity cards. The reader looks the number up.",
        "short": "Number-only cards",
        "card": "proximity"
      },
      {
        "id": "keyed",
        "label": "Door cards that hold a key",
        "hint": "Secure contactless cards.",
        "short": "Door cards with a key",
        "card": "access"
      },
      {
        "id": "blank",
        "label": "Smart cards nobody set up",
        "hint": "They have a chip for certificates, and nothing on it.",
        "short": "Smart cards, not set up",
        "card": "unknown"
      },
      {
        "id": "certificate",
        "label": "Smart cards with staff certificates",
        "hint": "People sign in to computers with them.",
        "short": "Staff smart cards",
        "card": "enterprise"
      },
      {
        "id": "converged",
        "label": "One card for doors and computers",
        "hint": "Two applications on one card.",
        "short": "Combined cards",
        "card": "converged"
      },
      {
        "id": "fido",
        "label": "Security keys",
        "hint": "FIDO2 keys that hold passkeys.",
        "short": "Security keys",
        "card": "fido"
      },
      {
        "id": "unsure",
        "label": "Cards nobody can identify",
        "hint": "No paperwork, no supplier.",
        "short": "Unidentified cards",
        "card": null
      },
      {
        "id": "none",
        "label": "Nothing yet",
        "hint": "A new site or team.",
        "short": "Nothing yet",
        "card": null
      }
    ],
    "jobs": [
      {
        "id": "doors",
        "label": "Open doors",
        "hint": "Offices, gates, a plant room.",
        "verb": "open doors",
        "strictVerb": "open doors only for a genuine card",
        "need": "door",
        "strict": "door-key",
        "place": "one door reader of each type",
        "buy": {
          "id": "door-cards",
          "what": "door cards that hold a key",
          "plain": "door cards of the type your readers accept"
        }
      },
      {
        "id": "computers",
        "label": "Sign in to work computers",
        "hint": "Desks, shared workstations, laptops.",
        "verb": "sign in to computers",
        "need": "workstation",
        "place": "one computer of each type",
        "buy": {
          "id": "smart-cards",
          "what": "smart cards for certificate sign-in"
        }
      },
      {
        "id": "web",
        "label": "Sign in to web and cloud services",
        "hint": "Mail, finance, administration, without a password.",
        "verb": "sign in to web services",
        "need": "passkey",
        "place": "the sign-in service and one device of each type",
        "buy": {
          "id": "security-keys",
          "what": "security keys"
        }
      }
    ],
    "must": [
      {
        "id": "copy",
        "label": "A copied card must not open a door",
        "hint": "The reader has to check a key, not only a number.",
        "needs": "doors"
      },
      {
        "id": "one",
        "label": "People may carry only one credential",
        "hint": "One loss then stops everything it does.",
        "needs": "two"
      },
      {
        "id": "readers",
        "label": "The door readers cannot change this year",
        "hint": "Budget, listed building, somebody else’s lease.",
        "needs": "doors"
      },
      {
        "id": "agile",
        "label": "It must be able to change cryptography later",
        "hint": "Including post-quantum signatures.",
        "needs": null
      }
    ],
    "mix": {
      "ask": "Do the same people carry more than one of these?",
      "hint": "Somebody with a badge and a security key needs less than two people with one each.",
      "answers": [
        {
          "id": "same",
          "label": "The same people"
        },
        {
          "id": "split",
          "label": "Different people"
        }
      ]
    },
    "site": [
      {
        "id": "formats",
        "layer": "reader",
        "node": "Door reader",
        "job": "doors",
        "strict": false,
        "fix": "configure",
        "ask": "Do the door readers accept these cards?",
        "hint": "A card that opens the doors today already answers this.",
        "no": "Find out which card types the readers accept, before choosing a card",
        "check": "Try a sample at one door reader of each type",
        "proof": "The sample opens the door, and a cancelled sample does not.",
        "change": "A reader that refuses the card turns a card order into a reader order."
      },
      {
        "id": "readers",
        "layer": "reader",
        "node": "Door reader",
        "job": "doors",
        "strict": true,
        "fix": "buy",
        "buy": "door readers that check a key",
        "ask": "Can the door readers check a key on the card?",
        "hint": "Many read only a number, even from a secure card. The model on the back of the reader settles it.",
        "no": "Reconfigure or replace the readers, starting with the doors that matter most",
        "check": "Ask the access system supplier which readers check a key, and which only read a number",
        "proof": "A card with the right number and the wrong key is refused at each type of reader.",
        "change": "Readers that only see a number make every card behave like a number-only card."
      },
      {
        "id": "controller",
        "layer": "application",
        "node": "Access system",
        "job": "doors",
        "strict": true,
        "fix": "configure",
        "ask": "Can the access system enrol cards with keys?",
        "hint": "The software that decides who may open which door.",
        "no": "Upgrade or reconfigure the access system, before the card order",
        "check": "Ask the access system supplier which credentials it can enrol",
        "proof": "One sample card is enrolled, opens a door, is cancelled and is refused.",
        "change": "A system that cannot enrol the card stops the plan here, whatever the card can do."
      },
      {
        "id": "keys",
        "layer": "service",
        "node": "Card keys and issue",
        "job": "doors",
        "strict": true,
        "fix": "configure",
        "ask": "Do you know who holds the keys on the cards?",
        "hint": "You, the installer or the card supplier.",
        "no": "Agree in writing who holds the card keys, and how you would leave the supplier",
        "check": "Ask the supplier who holds the keys, and whether they are unique to you",
        "proof": "A written answer that names the key holder and the way out.",
        "change": "Keys held only by a supplier make every later order an order from that supplier."
      },
      {
        "id": "slots",
        "layer": "reader",
        "node": "Card reader",
        "job": "computers",
        "route": "card",
        "fix": "buy",
        "buy": "card readers for the computers",
        "ask": "Do the computers have a smart card reader?",
        "hint": "Built in, in the keyboard, or plugged in.",
        "no": "Equip one group of computers with card readers, and learn from it",
        "check": "Look at one computer of each type for a card reader",
        "proof": "The computer sees the card when it is inserted.",
        "change": "Readers for every desk can cost more than the cards."
      },
      {
        "id": "computers",
        "layer": "application",
        "node": "Computer sign-in",
        "job": "computers",
        "route": "card",
        "fix": "configure",
        "ask": "Is sign-in set up to accept a certificate?",
        "hint": "A setting in the directory and on each managed computer.",
        "no": "Set up certificate sign-in for one group of computers",
        "check": "Test certificate sign-in on one managed computer of each type",
        "proof": "A test account signs in with a card, and fails with a revoked one.",
        "change": "If sign-in cannot take certificates, a passkey route may be the shorter one."
      },
      {
        "id": "issuer",
        "layer": "service",
        "node": "Certificate service",
        "job": "computers",
        "route": "card",
        "fix": "configure",
        "ask": "Can someone issue, renew and cancel certificates?",
        "hint": "A certificate authority of your own, or a service you buy.",
        "no": "Set up a certificate service, or buy one, before anyone enrols a card",
        "check": "Find out who runs your certificate authority",
        "proof": "A certificate is issued, and its cancellation reaches the computers.",
        "change": "Without an issuer the cards stay blank, however capable they are."
      },
      {
        "id": "ports",
        "layer": "reader",
        "node": "People’s devices",
        "job": "web",
        "route": "card",
        "fix": "configure",
        "ask": "Can people plug in or tap a security key?",
        "hint": "A USB port or contactless on every device they sign in from.",
        "no": "Allow security keys on the devices people sign in from, or choose a key that fits them",
        "check": "Try one key on each type of device people sign in from",
        "proof": "The same key signs in from a computer and from a phone.",
        "change": "Closed ports or phones without contactless decide which key fits, or whether one does."
      },
      {
        "id": "provider",
        "layer": "application",
        "node": "Sign-in service",
        "job": "web",
        "route": "any",
        "fix": "configure",
        "ask": "Does the sign-in service accept passkeys?",
        "hint": "The service people meet when they open mail or a cloud application.",
        "no": "Turn on passkeys in the sign-in service, or plan its replacement",
        "check": "Ask who runs the sign-in service whether it accepts passkeys, and for which people",
        "proof": "A test account signs in with a passkey, and the password no longer works for it.",
        "change": "A service that refuses passkeys makes any key useless there."
      },
      {
        "id": "recovery",
        "layer": "service",
        "node": "Account recovery",
        "job": "web",
        "route": "any",
        "fix": "configure",
        "ask": "Is there a safe way back in after a loss?",
        "hint": "Safe means no weaker than the key that was lost.",
        "no": "Design recovery before giving out anything new",
        "check": "Write down what happens today when someone loses their way in",
        "proof": "Two people try to recover an account. The owner succeeds and the other one does not.",
        "change": "Weak recovery lets an attacker walk around the new credential."
      },
      {
        "id": "devices",
        "layer": "credential",
        "node": "People’s own work device",
        "job": "computers,web",
        "route": "device",
        "fix": "none",
        "ask": "Does everybody have a work computer or phone of their own?",
        "hint": "Not on a ward, a shop floor or a shared desk.",
        "no": "Leave device sign-in to the people who have a device of their own",
        "check": "Count the people who share a device, or have none",
        "proof": "A list of people without a device of their own.",
        "change": "If everybody has one, a passkey on that device may remove the need to buy anything."
      },
      {
        "id": "builtin",
        "layer": "application",
        "node": "Computer sign-in",
        "job": "computers",
        "route": "device",
        "fix": "configure",
        "ask": "Can the computers sign people in with a built-in passkey or PIN?",
        "hint": "A key kept in the computer’s own security chip.",
        "no": "Set up the computers’ built-in sign-in for one group",
        "check": "Test built-in sign-in on one managed computer of each type",
        "proof": "A test account signs in without a password, and stops when the computer is reported lost.",
        "change": "Older or unmanaged computers may not support it."
      },
      {
        "id": "owner",
        "layer": "operations",
        "node": "Issue, loss and return",
        "job": "doors,computers,web",
        "route": "any",
        "fix": "configure",
        "ask": "Does one team look after issue, loss and return?",
        "hint": "Who cancels a lost card on a Friday evening?",
        "no": "Name an owner for issue, loss and return",
        "check": "Find out who cancels a lost credential, and how fast",
        "proof": "A lost credential is reported, and is refused everywhere within the time you promised.",
        "change": "Without an owner, every other control ages."
      }
    ],
    "layers": {
      "credential": "The credential itself",
      "setup": "How the credential is set up",
      "reader": "The reader",
      "application": "The application",
      "service": "The service behind it",
      "operations": "Day-to-day running",
      "people": "Who carries what"
    },
    "states": {
      "shown": "Tested",
      "assumed": "Assumed",
      "setup": "Needs setup",
      "no": "Incompatible",
      "open": "Not enough evidence",
      "add": "To add"
    },
    "sources": {
      "tested": "You said this was tested.",
      "believed": "You believe so. Nobody has tested it.",
      "missing": "You said this is missing.",
      "failed": "You tried one, and it did not work.",
      "unanswered": "Not answered yet.",
      "example": "A simulated card of this type did it. Yours has not been tried."
    },
    "cannot": "This type of card only sends a number. It has no key to prove anything with.",
    "varies": "The simulated card did not show it. Some products of this type can, and others cannot. The name of the type does not say.",
    "unknownCard": "Nobody has identified these cards, so nothing can be said about them yet.",
    "enrol": {
      "doors": "Enrol the cards you have for the doors",
      "computers": "Put staff certificates on the cards you have",
      "web": "Set up the keys you have, with a PIN, and register them"
    },
    "enrolDevice": {
      "computers": "Register each person’s computer for sign-in",
      "web": "Have each person register a passkey on their own device"
    },
    "routes": [
      {
        "id": "reuse",
        "label": "Use what you have",
        "gain": "Nothing new to carry, issue or pay for.",
        "cost": "You depend on what the present cards turn out to do."
      },
      {
        "id": "devices",
        "label": "Use the devices people have",
        "gain": "No credential to order. Sign-in moves to a key kept in each person’s own device.",
        "cost": "It does nothing for doors or shared computers, and a lost device is a lost credential."
      },
      {
        "id": "add",
        "label": "Buy only for the gap",
        "gain": "What works stays in use, and the order covers only what it cannot do.",
        "cost": "People may carry two things, and you run two ways of issuing them."
      },
      {
        "id": "one",
        "label": "Move everyone to one new card",
        "single": "Replace all of today’s credentials",
        "gain": "One thing to carry, issue and cancel.",
        "singleGain": "One type to issue and support.",
        "cost": "You replace credentials that still work, and one loss stops everything. Old and new overlap until the last system has changed.",
        "singleCost": "You replace credentials that may still do the job."
      }
    ],
    "combined": "one card for every job you named",
    "outcomes": {
      "retain": {
        "title": "Keep what you have",
        "order": "Nothing here needs an order."
      },
      "check": {
        "title": "Keep what you have, and check it",
        "order": "Nothing here needs an order yet."
      },
      "device": {
        "title": "Use the devices people have",
        "order": "No new credential is needed for sign-in."
      },
      "provision": {
        "title": "Set up what you have",
        "order": "No new credentials are needed for this."
      },
      "investigate": {
        "title": "Do not order yet",
        "order": "One answer decides whether you need to buy anything."
      },
      "order": {
        "title": "Order only for the gap",
        "order": "Order samples first. The full quantity follows the pilot."
      },
      "stage": {
        "title": "Prepare first, then order",
        "order": "Order after what the credentials depend on is ready."
      },
      "hold": {
        "title": "No card order fixes this yet",
        "order": "What you ruled out is what the job depends on."
      }
    },
    "supplier": {
      "door": [
        "Which number format do these cards send, and will the same format be supplied later?"
      ],
      "door-key": [
        "Which readers check this card’s key? Name models and settings.",
        "Is the key unique to each card? Who creates and holds the keys?",
        "Can another supplier issue cards for our system?"
      ],
      "workstation": [
        "Can the sign-in application be added to cards we already have?",
        "Which algorithms, key sizes and PIN rules does it support?",
        "What software do our computers need?"
      ],
      "passkey": [
        "Which FIDO2 version and user verification does it support?",
        "How many passkeys can it hold?",
        "Can it be reset and given to someone else?"
      ],
      "post-quantum": [
        "Which post-quantum signatures do you support, and can issued cards be updated? Answer in writing.",
        "Can keys and algorithms be changed on issued cards without recalling them?"
      ]
    },
    "residual": {
      "door": "A copied number would open the same doors.",
      "door-key": "A lost or borrowed card opens the door until it is cancelled. The key proves the card, not the person.",
      "workstation": "A shared PIN, or a slow cancellation, undoes the benefit of the card.",
      "passkey": "If account recovery is weaker than the key, an attacker will use recovery.",
      "post-quantum": "No finished PIV standard settles post-quantum cards yet. NIST’s 2026 papers are working drafts."
    },
    "agile": {
      "title": "List the systems that check these credentials, and the algorithm each one uses",
      "why": "You asked for a credential that can change cryptography later. The systems that check it have to change too.",
      "proof": "A list that names an owner for each system.",
      "change": "A supplier who shows a working post-quantum signature that your systems accept."
    },
    "because": {
      "unsupported": "This kind of credential cannot do it.",
      "check-failed": "The check was made and failed.",
      "not-found": "The name did not answer. It may be possible to add it.",
      "not-declared": "It does not say it can. It may be possible to add it.",
      "absent": "The card was asked, and it is not there.",
      "setup": "It depends on setup, not on a different card.",
      "not-askable": "A real one has to show it.",
      "not-asked": "Nobody has asked it yet.",
      "unanswered": "It was asked, but the answer could not be checked.",
      "weaker-evidence": "It is declared, not demonstrated.",
      "no-credential": "You have no credential for this yet.",
      "not-identified": "Nobody has identified these cards yet."
    },
    "examples": [
      {
        "id": "badges",
        "label": "A badge was copied",
        "story": "An office opens its doors with cards that send a number. One was copied. Nobody has looked at the readers.",
        "intent": {
          "today": [
            "number"
          ],
          "jobs": [
            "doors"
          ],
          "must": [
            "copy"
          ]
        }
      },
      {
        "id": "drawer",
        "label": "A drawer of unused smart cards",
        "story": "Smart cards were bought years ago and never set up. People now need to sign in to computers without a password.",
        "intent": {
          "today": [
            "blank"
          ],
          "jobs": [
            "computers"
          ],
          "think": [
            "slots"
          ],
          "lack": [
            "issuer",
            "devices"
          ]
        }
      },
      {
        "id": "merger",
        "label": "Two estates after a merger",
        "story": "One company has number-only badges. The other has staff smart cards. Everybody needs the doors and the computers.",
        "intent": {
          "today": [
            "number",
            "certificate"
          ],
          "jobs": [
            "doors",
            "computers"
          ],
          "must": [
            "copy"
          ],
          "mix": [
            "split"
          ],
          "have": [
            "computers",
            "issuer"
          ],
          "think": [
            "readers"
          ],
          "lack": [
            "devices"
          ]
        }
      },
      {
        "id": "cloud",
        "label": "Moving mail and finance to the cloud",
        "story": "Door cards work well. Web sign-in still uses passwords, and somebody has suggested a new card for everything.",
        "intent": {
          "today": [
            "keyed"
          ],
          "jobs": [
            "doors",
            "web"
          ],
          "have": [
            "formats"
          ],
          "think": [
            "provider"
          ]
        }
      }
    ],
    "assumptions": [
      "Every group of people needs every job you named. Plan them apart if that is not so.",
      "A simulated card stands for each type you use. Yours may do more, or less.",
      "No answer counts as not known. It never counts as in place.",
      "The rules are one published method. Another method could weigh the same facts differently."
    ]
  },
  "related": {
    "base": "https://edwardcher.online",
    "links": [
      {
        "id": "metadata-keys",
        "cards": [
          "fido"
        ],
        "needs": [
          "passkey",
          "post-quantum"
        ],
        "label": "Look up a real key in FIDO MDS Explorer",
        "why": "This key is simulated. For one you may buy, compare what its maker declares.",
        "href": "/fido-mds-explorer/?type=security-key",
        "lookup": true
      },
      {
        "id": "metadata-cards",
        "cards": [
          "unknown",
          "enterprise",
          "converged"
        ],
        "needs": [
          "passkey"
        ],
        "label": "See smart cards with passkeys in FIDO MDS Explorer",
        "why": "This card has no passkey application. Some smart cards declare one.",
        "href": "/fido-mds-explorer/?type=smart-card"
      },
      {
        "id": "copied-badge",
        "cards": [
          "proximity"
        ],
        "needs": [
          "door",
          "door-key"
        ],
        "label": "Watch a badge like this being copied",
        "why": "The Invisible Signal shows what the missing key costs at the staff entrance.",
        "href": "/workbench/invisible-signal/?scene=clone"
      },
      {
        "id": "relayed-badge",
        "cards": [
          "access",
          "converged"
        ],
        "needs": [
          "door",
          "door-key"
        ],
        "label": "Watch a genuine badge being relayed",
        "why": "A key stops a copy. It does not show how far away the card is.",
        "href": "/workbench/invisible-signal/?scene=relay"
      },
      {
        "id": "office",
        "cards": [
          "enterprise",
          "converged"
        ],
        "needs": [
          "workstation"
        ],
        "label": "Watch a copied card sign in at a desk",
        "why": "The proof only helps if the system asks for it. The Invisible Signal shows an office where nobody does.",
        "href": "/workbench/invisible-signal/?scene=office"
      },
      {
        "id": "case",
        "cards": [
          "unknown",
          "enterprise",
          "converged"
        ],
        "needs": [
          "workstation"
        ],
        "label": "The Case for Smart Cards",
        "why": "When a card is worth issuing, and when something simpler is better.",
        "href": "/identity/the-case-for-smart-cards/"
      },
      {
        "id": "pocket",
        "cards": [
          "government"
        ],
        "needs": [
          "service"
        ],
        "label": "Watch a card answer through a pocket",
        "why": "The Invisible Signal shows why a card should release nothing without an access key.",
        "href": "/workbench/invisible-signal/?scene=pocket"
      }
    ],
    "knowledge": [
      [
        "Simulated",
        "This key, on this page. It says nothing about a product."
      ],
      [
        "Observed",
        "What a real key answers when you ask it."
      ],
      [
        "Declared",
        "What its maker published in the FIDO metadata."
      ],
      [
        "Assured",
        "What an independent evaluation established, within its scope."
      ]
    ],
    "match": "A matching entry describes a model. It does not show that the key in your hand is genuine."
  },
  "cards": [
    {
      "id": "unknown",
      "mode": "synthetic",
      "kind": "apdu",
      "fixture": "KU/U01",
      "vertical": "Unknown card",
      "name": "Unmarked staff card",
      "print": "",
      "question": "Keep these cards, or replace them?",
      "opening": "A drawer of unmarked staff cards. No paperwork, no supplier. One of them is in the reader. Ask it what it can do, then decide on evidence.",
      "standard": "Workforce identity, inspired by PIV. Not a PIV card.",
      "transport": "Contact · T=1",
      "atr": "3B800181",
      "application": "workforce",
      "objects": [
        {
          "id": "algorithms",
          "label": "Declared algorithms",
          "tag": "54",
          "value": "EC-P256",
          "hex": "80CA000200",
          "limit": "The application says so. Nothing has been signed."
        },
        {
          "id": "credential",
          "label": "Enrolled credential",
          "tag": "57",
          "value": null,
          "hex": "80CA000300",
          "limit": "Nothing is enrolled in this slot now. It does not say why."
        }
      ],
      "steps": [
        {
          "finding": "transport",
          "ask": "Is anything there?",
          "run": "card connect",
          "means": "Something answered. That is all. Four other cards in this lab answer in exactly the same way, so it cannot tell you what this one is.",
          "field": "The answer to reset, or ATR, sets up communication. Tools that name a card from its ATR are matching a list, not reading an identity.",
          "layer": "connection"
        },
        {
          "finding": "passkey",
          "ask": "Can it hold passkeys?",
          "run": "app select passkey",
          "means": "This application does not answer here today. The card may still hold others.",
          "field": "6A82 means the name was not found. A disabled application, or one blocked on this interface, can look the same.",
          "layer": "application"
        },
        {
          "finding": "workforce",
          "ask": "Does it know the workforce application?",
          "run": "app select workforce",
          "means": "So it is not blank. Someone installed an identity application on it.",
          "field": "On a real PIV card you would select A0 00 00 03 08 00 00 10 00 01 00.",
          "layer": "application",
          "source": "pivdata"
        },
        {
          "finding": "algorithms",
          "ask": "What does it say it can do?",
          "run": "app read algorithms",
          "means": "It says it can sign with a current algorithm. It does not mention a post-quantum one. This is a claim, not a demonstration.",
          "field": "An algorithm list describes software. It says nothing about whether a key exists.",
          "layer": "contents"
        },
        {
          "finding": "credential",
          "ask": "Then where is its credential?",
          "run": "app read credential",
          "means": "Nowhere. The application is installed, but nothing is enrolled. This card is able, not ready.",
          "field": "A real PIV card keeps an X.509 certificate at object 5FC105. It can be read without a PIN. An empty container is a common sign of a card that was never issued, or was wiped.",
          "layer": "contents",
          "source": "pivdata",
          "turn": true
        }
      ],
      "needs": [
        "workstation",
        "passkey",
        "post-quantum"
      ],
      "then": {
        "card": "enterprise",
        "label": "See the same kind of card after enrolment"
      },
      "roles": [
        [
          "Credential",
          "Protects the key or identity application"
        ],
        [
          "Host / middleware",
          "Translates requests into supported card operations"
        ],
        [
          "Identity provider / issuer",
          "Establishes credential lifecycle and identity trust"
        ],
        [
          "Relying application",
          "Decides whether the evidence satisfies policy"
        ]
      ],
      "boundary": "Five documented questions, and no guessing. Enrolling or changing this card needs its issuer.",
      "layers": [
        {
          "name": "Interface",
          "standardConcept": "PC/SC / ISO 7816 command-response",
          "practitionerQuestion": "Reader channel and application selection",
          "labScope": "Synthetic ATR and fictional AID"
        },
        {
          "name": "Application",
          "standardConcept": "PIV: logical data objects, key references, certificate containers",
          "practitionerQuestion": "Read public application and certificate information where authorised",
          "labScope": "Fictional public identity and algorithm declarations; no real PIV data objects"
        },
        {
          "name": "Cryptography",
          "standardConcept": "Key operation with challenge or data; relying-party verification",
          "practitionerQuestion": "Distinguish a public certificate or algorithm from proof of possession",
          "labScope": "Nothing is enrolled, so there is no key to test"
        },
        {
          "name": "Lifecycle",
          "standardConcept": "Issuance, renewal, revocation and middleware compatibility",
          "practitionerQuestion": "Establish administrative authority and preserve existing credentials",
          "labScope": "Not implemented"
        }
      ],
      "sources": [
        "piv",
        "pivpqc",
        "ctap",
        "mldsa",
        "mlkem",
        "pivdata"
      ],
      "conclusion": "Do not replace them yet. They have the application for certificate sign-in, but no certificate. Passkeys would need something else."
    },
    {
      "id": "proximity",
      "mode": "synthetic",
      "kind": "tag",
      "fixture": "KU/P01",
      "vertical": "Proximity",
      "name": "Proximity card",
      "print": "ACCESS",
      "question": "It opens the door. Is it the right card?",
      "opening": "Staff hold this card to a reader and the door opens. Find out what the reader learns, and whether a copy would do as well.",
      "standard": "Identifier-only door access. Not a product or a real card format.",
      "transport": "Proximity · sends a number",
      "atr": null,
      "application": null,
      "number": "Site 019, card 20417",
      "steps": [
        {
          "finding": "transport",
          "ask": "Is anything there?",
          "run": "card connect",
          "means": "The reader powers the card and the card answers. There is no chip to select an application on.",
          "field": "Low-frequency proximity cards have no answer to reset. A phone that reads contactless payment cards usually cannot see them.",
          "layer": "connection"
        },
        {
          "finding": "door-number",
          "ask": "What does it tell the door?",
          "run": "door read",
          "means": "A site code and a card number. The access system looks the number up and decides. This is enough to open a door.",
          "field": "The number is often printed on the card. Number formats differ, so ask the supplier for the exact one before you order.",
          "layer": "contents",
          "source": "pacs"
        },
        {
          "finding": "door-proof",
          "ask": "Can it prove it is not a copy?",
          "run": "door challenge",
          "means": "No. It sends the same number again. A copy would send it too, and the reader could not tell them apart.",
          "field": "NIST guidance for US federal cards says the same of any check that only reads data: a copy passes. A check of a card key does not.",
          "layer": "key",
          "source": "pacs",
          "turn": true
        }
      ],
      "needs": [
        "door-key",
        "door"
      ],
      "then": {
        "card": "access",
        "label": "Try a card that can prove a key"
      },
      "roles": [
        [
          "Card",
          "Carries a number, and perhaps a key"
        ],
        [
          "Door reader",
          "Reads the number, or checks the key"
        ],
        [
          "Controller and access system",
          "Decides whether this number may open this door, now"
        ],
        [
          "Card issuer",
          "Issues cards, controls the keys and cancels lost cards"
        ]
      ],
      "boundary": "A documented limit, not a fault. For a low-risk door, a number may be all you need.",
      "layers": [
        {
          "name": "Interface",
          "standardConcept": "Low-frequency proximity: the card sends its number when powered",
          "practitionerQuestion": "Which readers accept this frequency and format",
          "labScope": "A simulated read"
        },
        {
          "name": "Data",
          "standardConcept": "Site code and card number",
          "practitionerQuestion": "Who assigns numbers, and are they unique",
          "labScope": "An invented number"
        },
        {
          "name": "Cryptography",
          "standardConcept": "None",
          "practitionerQuestion": "What would a copy be unable to do",
          "labScope": "Shown by asking twice"
        },
        {
          "name": "Lifecycle",
          "standardConcept": "Cancel the number in the access system",
          "practitionerQuestion": "How fast is a lost card cancelled everywhere",
          "labScope": "Not implemented"
        }
      ],
      "sources": [
        "pacs"
      ],
      "conclusion": "It opens doors, and so would a copy. Keep it where that is acceptable. Where it is not, the card cannot be improved: you need one that proves a key, and readers that check it."
    },
    {
      "id": "access",
      "mode": "synthetic",
      "kind": "apdu",
      "fixture": "KU/A01",
      "vertical": "Secure access",
      "name": "Secure access card",
      "print": "ACCESS",
      "question": "It can prove itself. Will your doors ask?",
      "opening": "This contactless card looks like any other access card. It holds a key. Find out what that adds, and what your readers must do to use it.",
      "standard": "Door access with a card key, inspired by the PIV card authentication key. Not a PIV card.",
      "transport": "Contactless",
      "atr": null,
      "application": "access",
      "objects": [
        {
          "id": "door-number",
          "app": "access",
          "label": "Door number",
          "tag": "53",
          "value": "Site 019, card 20417",
          "hex": "80CA002100",
          "limit": "Anyone who can read this number can present it. It does not prove which card sent it."
        },
        {
          "id": "door-credential",
          "app": "access",
          "label": "Door credential",
          "tag": "57",
          "hex": "80CA002200",
          "limit": "A public key anyone may read. Reading it does not prove the card holds the private key.",
          "hexValue": "3059301306072A8648CE3D020106082A8648CE3D030107034200045BB149E61A1C69EA8229366BFDE70D43267407F74928A49D7904A32007DB9B439E075D41196222A730A877D8B88B076462AD677B17A21D89C626B1E3A57958A7"
        }
      ],
      "testKey": {
        "note": "PUBLISHED TEST KEY. Not a secret. Never use it for anything else.",
        "jwk": {
          "kty": "EC",
          "x": "W7FJ5hocaeqCKTZr_ecNQyZ0B_dJKKSdeQSjIAfbm0M",
          "y": "ngddQRliIqcwqHfYuIsHZGKtZ3sXoh2Jxiax46V5WKc",
          "crv": "P-256",
          "d": "PQDm6PWGspIl06s2AlefbEoNWUEvAL1SfacljBmZSUA"
        }
      },
      "steps": [
        {
          "finding": "transport",
          "ask": "Is anything there?",
          "run": "card connect",
          "means": "A contactless chip answers. That alone does not separate it from many other cards.",
          "field": "A reader may show a serial number at this point. Some door systems use only that number, which is no better than a proximity card.",
          "layer": "connection",
          "source": "pcsc"
        },
        {
          "finding": "access",
          "ask": "Does it know the door application?",
          "run": "app select access",
          "means": "A door application answers. This card has a chip that can do more than send a number.",
          "field": "Real products use their own application names. Ask the supplier which one your readers must be configured for.",
          "layer": "application"
        },
        {
          "finding": "door-number",
          "ask": "What does it tell the door?",
          "run": "app read door-number",
          "means": "A number, just like a proximity card. If your readers stop here, a copy of the number may be enough.",
          "field": "Many sites buy secure cards and still use only the number. What the reader checks matters more than what the card can do.",
          "layer": "contents",
          "source": "pacs"
        },
        {
          "finding": "door-credential",
          "ask": "Is it enrolled with a door key?",
          "run": "app read door-credential",
          "means": "Yes. It has a public key that the access system can remember. Anyone can read it, so it proves nothing yet.",
          "field": "A PIV card has a separate card authentication key for this, which works without a PIN. Many other access cards use a secret key shared with the readers, so ask who holds that key.",
          "layer": "contents",
          "source": "pivdata"
        },
        {
          "finding": "door-proof",
          "ask": "Can it prove it is not a copy?",
          "run": "keys prove",
          "means": "Yes. It signed a new random challenge, and the signature matches the door credential. A copied number or credential could not do this.",
          "field": "NIST calls this check PKI-CAK. It proves the card, not the person. Anyone holding the card can pass it.",
          "layer": "key",
          "source": "pacs",
          "turn": true
        }
      ],
      "needs": [
        "door-key",
        "door",
        "workstation"
      ],
      "then": {
        "card": "converged",
        "label": "Try one card for doors and computers"
      },
      "roles": [
        [
          "Card",
          "Carries a number, and perhaps a key"
        ],
        [
          "Door reader",
          "Reads the number, or checks the key"
        ],
        [
          "Controller and access system",
          "Decides whether this number may open this door, now"
        ],
        [
          "Card issuer",
          "Issues cards, controls the keys and cancels lost cards"
        ]
      ],
      "boundary": "The signature is real, but the card is not. A secure card protects a door only if the reader checks the key.",
      "layers": [
        {
          "name": "Interface",
          "standardConcept": "ISO/IEC 14443 contactless",
          "practitionerQuestion": "Which readers and formats are supported",
          "labScope": "A simulated contactless channel"
        },
        {
          "name": "Application",
          "standardConcept": "Door access application with a number and a key",
          "practitionerQuestion": "Does the reader check the key, or only read the number",
          "labScope": "An invented application"
        },
        {
          "name": "Cryptography",
          "standardConcept": "Challenge and response with a card key, such as PIV PKI-CAK",
          "practitionerQuestion": "Who controls the keys, and can you change supplier",
          "labScope": "Signs a new challenge with a published test key"
        },
        {
          "name": "Lifecycle",
          "standardConcept": "Enrolment, key management, cancellation",
          "practitionerQuestion": "Who issues, replaces and cancels cards",
          "labScope": "Not implemented"
        }
      ],
      "sources": [
        "pacs",
        "pivdata",
        "piv",
        "pcsc"
      ],
      "conclusion": "The card can prove it is not a copy. The door is only as strong as its reader, so check that yours will ask, and that you control the keys."
    },
    {
      "id": "enterprise",
      "mode": "synthetic",
      "kind": "apdu",
      "fixture": "KU/E01",
      "vertical": "Enterprise",
      "name": "Enrolled staff card",
      "print": "STAFF",
      "question": "The card is enrolled. Is that enough to trust it?",
      "opening": "This is the same kind of card after its issuer enrolled it. A credential you can read can also be copied. Make the card prove the key is its own.",
      "standard": "Workforce identity, inspired by PIV. Not a PIV card.",
      "transport": "Contact · T=1",
      "atr": "3B800181",
      "application": "workforce",
      "objects": [
        {
          "id": "algorithms",
          "label": "Declared algorithms",
          "tag": "54",
          "value": "EC-P256",
          "hex": "80CA000200",
          "limit": "The application says so. Nothing has been signed."
        },
        {
          "id": "credential",
          "label": "Enrolled credential",
          "tag": "57",
          "hexValue": "3059301306072A8648CE3D020106082A8648CE3D03010703420004FC969583ED0B1DA50F9F78F8FE272C9898106D13858B66AC80290599DACC97CBFA9C25AAA322947C73A568A320EA9DCFC4609A52AAB625A18AF1F47D88A22942",
          "hex": "80CA000300",
          "limit": "A public key anyone may read. Reading it does not prove the card holds the private key."
        }
      ],
      "testKey": {
        "note": "PUBLISHED TEST KEY. Not a secret. Never use it for anything else.",
        "jwk": {
          "kty": "EC",
          "x": "_JaVg-0LHaUPn3j4_icsmJgQbROFi2asgCkFmdrMl8s",
          "y": "-pwlqqMilHxzpWijIOqdz8RgmlKqtiWhivH0fYiiKUI",
          "crv": "P-256",
          "d": "p1nNBM3lfhd_i6Zl2n-C_5R1VCvKdFb7OqlI6uaTypM"
        }
      },
      "steps": [
        {
          "finding": "transport",
          "ask": "Is anything there?",
          "run": "card connect",
          "means": "The same answer as the unmarked card. Communication does not tell them apart.",
          "field": "Compare the bytes with the unmarked card. They are identical.",
          "layer": "connection"
        },
        {
          "finding": "passkey",
          "ask": "Can it hold passkeys?",
          "run": "app select passkey",
          "means": "No passkey application answers. Enrolment gave this card a certificate, not a passkey. They are separate applications.",
          "field": "6A82 means the name was not found. Many products offer both on one card, so ask for the exact configuration.",
          "layer": "application"
        },
        {
          "finding": "workforce",
          "ask": "Does it know the workforce application?",
          "run": "app select workforce",
          "means": "The same application answers.",
          "field": "On a real PIV card you would select A0 00 00 03 08 00 00 10 00 01 00.",
          "layer": "application",
          "source": "pivdata"
        },
        {
          "finding": "algorithms",
          "ask": "What does it say it can do?",
          "run": "app read algorithms",
          "means": "The same claim as the unmarked card. The difference is still hidden.",
          "field": "Two cards can declare the same algorithms and be in very different states.",
          "layer": "contents"
        },
        {
          "finding": "credential",
          "ask": "Is a credential enrolled?",
          "run": "app read credential",
          "means": "Yes. But anyone can read it, so anyone can copy it. A copy would look just as good up to this point.",
          "field": "A real PIV card keeps an X.509 certificate at object 5FC105. It can be read without a PIN.",
          "layer": "contents",
          "source": "pivdata"
        },
        {
          "finding": "possession",
          "ask": "Can it prove the key is its own?",
          "run": "keys prove",
          "means": "Yes. It signed a new random challenge, and the signature matches the enrolled key. A copied credential could not do this.",
          "field": "A real PIV card does this with GENERAL AUTHENTICATE, usually after a PIN. This lab signs with a published test key held in software.",
          "layer": "key",
          "source": "piv",
          "turn": true
        }
      ],
      "needs": [
        "workstation",
        "passkey",
        "post-quantum"
      ],
      "then": {
        "card": "silent",
        "label": "Try a card that answers nothing"
      },
      "roles": [
        [
          "Credential",
          "Protects the key or identity application"
        ],
        [
          "Host / middleware",
          "Translates requests into supported card operations"
        ],
        [
          "Identity provider / issuer",
          "Establishes credential lifecycle and identity trust"
        ],
        [
          "Relying application",
          "Decides whether the evidence satisfies policy"
        ]
      ],
      "boundary": "The signature is real, but the card is not. It proves the method, not any hardware.",
      "layers": [
        {
          "name": "Interface",
          "standardConcept": "PC/SC / ISO 7816 command-response",
          "practitionerQuestion": "Reader channel and application selection",
          "labScope": "Synthetic ATR and fictional AID"
        },
        {
          "name": "Application",
          "standardConcept": "PIV: logical data objects, key references, certificate containers",
          "practitionerQuestion": "Read public application and certificate information where authorised",
          "labScope": "Fictional public identity and algorithm declarations; no real PIV data objects"
        },
        {
          "name": "Cryptography",
          "standardConcept": "Key operation with challenge or data; relying-party verification",
          "practitionerQuestion": "Distinguish a public certificate or algorithm from proof of possession",
          "labScope": "The simulated card signs a new challenge with a published test key held in software"
        },
        {
          "name": "Lifecycle",
          "standardConcept": "Issuance, renewal, revocation and middleware compatibility",
          "practitionerQuestion": "Establish administrative authority and preserve existing credentials",
          "labScope": "Not implemented"
        }
      ],
      "sources": [
        "piv",
        "pivpqc",
        "ctap",
        "mldsa",
        "mlkem",
        "pivdata"
      ],
      "conclusion": "Enough to start a pilot, not to trust it alone. The card proved that the key is its own. Your issuer, computers and policies still have to do their part."
    },
    {
      "id": "converged",
      "mode": "synthetic",
      "kind": "apdu",
      "fixture": "KU/D01",
      "vertical": "Converged",
      "name": "Converged staff card",
      "print": "STAFF",
      "question": "One card, two jobs. Do both work?",
      "opening": "One card for doors and computers. Each job has its own application and its own key. Check both, because one working says nothing about the other.",
      "standard": "Physical and logical access on one card, inspired by PIV. Not a PIV card.",
      "transport": "Contact and contactless",
      "atr": null,
      "application": "access",
      "applications": [
        "access",
        "workforce"
      ],
      "objects": [
        {
          "id": "door-number",
          "app": "access",
          "label": "Door number",
          "tag": "53",
          "value": "Site 019, card 20417",
          "hex": "80CA002100",
          "limit": "Anyone who can read this number can present it. It does not prove which card sent it."
        },
        {
          "id": "door-credential",
          "app": "access",
          "label": "Door credential",
          "tag": "57",
          "hex": "80CA002200",
          "limit": "A public key anyone may read. Reading it does not prove the card holds the private key.",
          "hexValue": "3059301306072A8648CE3D020106082A8648CE3D0301070342000418FB9B853601389028762F8FBD4ADAA75FDC29EAC0B6EBF18DD0ACA70A0C18DD85169DA7D81435A0E275EAA7612780D0EDF486D950F82530EA84486491A951B5"
        },
        {
          "id": "algorithms",
          "label": "Declared algorithms",
          "tag": "54",
          "value": "EC-P256",
          "hex": "80CA000200",
          "limit": "The application says so. Nothing has been signed.",
          "app": "workforce"
        },
        {
          "id": "credential",
          "label": "Enrolled credential",
          "tag": "57",
          "hexValue": "3059301306072A8648CE3D020106082A8648CE3D03010703420004410893E8BC501A88819619AE9F6A58C2DEFA1B0D4897A3318FC7F4B6DF3E2C9EAF8894291FBA37B02EC5F9261551839814742FE5784EF94BE0ED92B47773BDE4",
          "hex": "80CA000300",
          "limit": "A public key anyone may read. Reading it does not prove the card holds the private key.",
          "app": "workforce"
        }
      ],
      "testKeys": {
        "access": {
          "note": "PUBLISHED TEST KEY. Not a secret. Never use it for anything else.",
          "jwk": {
            "kty": "EC",
            "x": "GPubhTYBOJAodi-PvUrap1_cKerAtuvxjdCspwoMGN0",
            "y": "hRadp9gUNaDideqnYSeA0O30htlQ-CUw6oRIZJGpUbU",
            "crv": "P-256",
            "d": "rJQPkX-TCUyKx1W_IwkNAprNECQm8915X1oMC8eKO_o"
          }
        },
        "workforce": {
          "note": "PUBLISHED TEST KEY. Not a secret. Never use it for anything else.",
          "jwk": {
            "kty": "EC",
            "x": "QQiT6LxQGoiBlhmun2pYwt76Gw1Il6Mxj8f0tt8-LJ4",
            "y": "r4iUKR-6N7AuxfkmFVGDmBR0L-V4TvlL4O2StHdzveQ",
            "crv": "P-256",
            "d": "1ZTnepX6hREGTxqmQOR3yOcizJE__3nmy9ZkR1AwEJw"
          }
        }
      },
      "steps": [
        {
          "finding": "transport",
          "ask": "Is anything there?",
          "run": "card connect",
          "means": "The card answers on both interfaces. Doors usually use one, computers often use the other.",
          "field": "Test each interface. A card can work at the door and still fail in a laptop reader.",
          "layer": "connection"
        },
        {
          "finding": "access",
          "ask": "Does it know the door application?",
          "run": "app select access",
          "means": "The door application answers.",
          "field": "Real products use their own application names. Ask the supplier which one your readers must be configured for.",
          "layer": "application"
        },
        {
          "finding": "door-number",
          "ask": "What does it tell the door?",
          "run": "app read door-number",
          "means": "A number, just like a proximity card. If your readers stop here, a copy of the number may be enough.",
          "field": "Many sites buy secure cards and still use only the number. What the reader checks matters more than what the card can do.",
          "layer": "contents",
          "source": "pacs"
        },
        {
          "finding": "door-credential",
          "ask": "Is it enrolled with a door key?",
          "run": "app read door-credential",
          "means": "Yes. It has a public key that the access system can remember. Anyone can read it, so it proves nothing yet.",
          "field": "A PIV card has a separate card authentication key for this, which works without a PIN. Many other access cards use a secret key shared with the readers, so ask who holds that key.",
          "layer": "contents",
          "source": "pivdata"
        },
        {
          "finding": "door-proof",
          "ask": "Can it prove it is not a copy?",
          "run": "keys prove",
          "means": "Yes. It signed a new random challenge, and the signature matches the door credential. A copied number or credential could not do this.",
          "field": "NIST calls this check PKI-CAK. It proves the card, not the person. Anyone holding the card can pass it.",
          "layer": "key",
          "source": "pacs"
        },
        {
          "finding": "workforce",
          "ask": "Does it know the workforce application?",
          "run": "app select workforce",
          "means": "A second, separate application answers. The two do not share a key.",
          "field": "On a real PIV card both keys sit in one application, with different access rules.",
          "layer": "application",
          "source": "pivdata"
        },
        {
          "finding": "algorithms",
          "ask": "What does it say it can do?",
          "run": "app read algorithms",
          "means": "It says it can sign with a current algorithm. It does not mention a post-quantum one.",
          "field": "Door and computer applications can support different algorithms. Ask about each.",
          "layer": "contents"
        },
        {
          "finding": "credential",
          "ask": "Is a sign-in credential enrolled?",
          "run": "app read credential",
          "means": "Yes, a different public key from the one for doors.",
          "field": "Two credentials mean two enrolments, two renewals and two things to cancel when the card is lost.",
          "layer": "contents",
          "source": "pivdata"
        },
        {
          "finding": "possession",
          "ask": "Can it prove the sign-in key is its own?",
          "run": "keys prove",
          "means": "Yes. It signed a new random challenge with its second key. Both jobs are now shown, each by its own proof.",
          "field": "A real PIV card asks for a PIN before it uses this key, but not before the door key.",
          "layer": "key",
          "source": "piv",
          "turn": true
        }
      ],
      "needs": [
        "door-key",
        "workstation",
        "door",
        "passkey",
        "post-quantum"
      ],
      "then": {
        "card": "silent",
        "label": "Try a card that answers nothing"
      },
      "roles": [
        [
          "Door reader",
          "Reads the number, or checks the key"
        ],
        [
          "Controller and access system",
          "Decides whether this number may open this door, now"
        ],
        [
          "Certificate issuer",
          "Enrols, renews and revokes the sign-in credential"
        ],
        [
          "Computers and applications",
          "Check the sign-in credential"
        ],
        [
          "Card owner",
          "One team must own loss and replacement for both jobs"
        ]
      ],
      "boundary": "The signatures are real, but the card is not. One card is convenient. It also makes one lost card matter more.",
      "layers": [
        {
          "name": "Interface",
          "standardConcept": "ISO/IEC 7816 contact and ISO/IEC 14443 contactless",
          "practitionerQuestion": "Which job uses which interface",
          "labScope": "One simulated channel"
        },
        {
          "name": "Application",
          "standardConcept": "Separate door and workforce applications",
          "practitionerQuestion": "Can each be updated without the other",
          "labScope": "Two invented applications"
        },
        {
          "name": "Cryptography",
          "standardConcept": "One key for each job, with different access rules",
          "practitionerQuestion": "Does the door check a key, and does sign-in need a PIN",
          "labScope": "Two published test keys"
        },
        {
          "name": "Lifecycle",
          "standardConcept": "Two enrolments on one card",
          "practitionerQuestion": "Who cancels both when the card is lost",
          "labScope": "Not implemented"
        }
      ],
      "sources": [
        "pacs",
        "piv",
        "pivdata",
        "pivpqc",
        "ctap",
        "mldsa",
        "mlkem"
      ],
      "conclusion": "Both jobs work, each on its own evidence. Choose this for a reason, not as an upgrade: it needs readers, certificates and one owner for every lost card."
    },
    {
      "id": "silent",
      "mode": "synthetic",
      "kind": "apdu",
      "fixture": "KU/S01",
      "vertical": "No match",
      "name": "Silent card",
      "print": "",
      "question": "When should you stop asking?",
      "opening": "This card powers up and then recognises nothing you name. Knowing when to stop is part of the skill.",
      "standard": "No application identified",
      "transport": "Contact · T=1",
      "atr": "3B800181",
      "application": null,
      "objects": [],
      "steps": [
        {
          "finding": "transport",
          "ask": "Is anything there?",
          "run": "card connect",
          "means": "It is alive. That is worth knowing: the chip and reader both work.",
          "field": "No answer at all would point to the reader, the contacts or a dead chip.",
          "layer": "connection"
        },
        {
          "finding": "passkey",
          "ask": "Can it hold passkeys?",
          "run": "app select passkey",
          "means": "No passkey application answers.",
          "field": "6A82 again. Each refusal rules out one name, on one interface.",
          "layer": "application"
        },
        {
          "finding": "workforce",
          "ask": "Does it know the workforce application?",
          "run": "app select workforce",
          "means": "No workforce application either.",
          "field": "6A82 again. Each refusal rules out one name, on one interface.",
          "layer": "application"
        },
        {
          "finding": "subscriber",
          "ask": "Is it a subscriber module?",
          "run": "app select subscriber",
          "means": "Not one this lab documents.",
          "field": "6A82 again. Each refusal rules out one name, on one interface.",
          "layer": "application"
        },
        {
          "finding": "payment",
          "ask": "Is it a payment card?",
          "run": "app select payment",
          "means": "No payment application answers.",
          "field": "6A82 again. Each refusal rules out one name, on one interface.",
          "layer": "application"
        },
        {
          "finding": "public-service",
          "ask": "Is it a public-service card?",
          "run": "app select public-service",
          "means": "Five documented questions, five refusals. Trying names at random would be probing, not discovery.",
          "field": "A card may hold applications under names you do not have. Absence of a match is not absence of an application.",
          "layer": "application",
          "turn": true
        }
      ],
      "needs": [
        "workstation",
        "passkey",
        "post-quantum"
      ],
      "then": {
        "card": "unknown",
        "label": "Go back to the unmarked card"
      },
      "roles": [
        [
          "Reader",
          "Provides evidence of communication"
        ],
        [
          "Card",
          "Responds to the bounded reference query"
        ],
        [
          "Issuer / owner",
          "Determines permitted investigation"
        ],
        [
          "Practitioner",
          "Reports unknowns without guessing"
        ]
      ],
      "boundary": "An honest unknown is a good result. It stops a purchase, or a disposal, that nobody can justify.",
      "layers": [
        {
          "name": "Interface",
          "standardConcept": "Reader and card communication",
          "practitionerQuestion": "Identify transport only; ATR does not uniquely identify a manufacturer",
          "labScope": "Virtual ATR also used by other fixtures"
        },
        {
          "name": "Application",
          "standardConcept": "Documented application selection only",
          "practitionerQuestion": "Do not interpret a failed query as absence of all applications",
          "labScope": "Five fictional names, and each returns 6A82"
        },
        {
          "name": "Cryptography",
          "standardConcept": "No known permitted operations",
          "practitionerQuestion": "Do not infer functionality or guess secrets",
          "labScope": "Unknown"
        },
        {
          "name": "Next action",
          "standardConcept": "Consult public documentation and owner-authorised fixtures",
          "practitionerQuestion": "Stop, classify limitations, then expand the documented model",
          "labScope": "No command enumeration or writes"
        }
      ],
      "sources": [
        "piv",
        "uicc"
      ],
      "conclusion": "Stop, and ask whoever issued it. You know enough to stop guessing, but not enough to keep it or throw it away."
    },
    {
      "id": "fido",
      "mode": "synthetic",
      "kind": "ctap",
      "fixture": "KU/F01",
      "vertical": "FIDO security key",
      "name": "Security key",
      "print": "PASSKEY",
      "question": "It supports passkeys. Is it ready for passwordless sign-in?",
      "opening": "The security key says it speaks the right protocol. Read the whole answer before you order a thousand.",
      "standard": "A subset of CTAP 2.2 GetInfo. Not a CTAP device.",
      "transport": "CTAP",
      "getInfoHex": "00A30182684649444F5F325F30684649444F5F325F3103500000000000000000000000000000000004A362726BF5627570F569636C69656E7450696EF4",
      "steps": [
        {
          "finding": "transport",
          "ask": "Is anything there?",
          "run": "card connect",
          "means": "A security key answered. It speaks its own language, so card questions do not apply.",
          "field": "Over NFC, a real security key can also be selected like a card application.",
          "layer": "connection",
          "source": "ctap"
        },
        {
          "finding": "passkey",
          "ask": "Which passkey versions does it speak?",
          "run": "fido info",
          "means": "It says FIDO2, the version that creates passkeys. Buyers often stop reading here.",
          "field": "authenticatorGetInfo is command 0x04. The answer is a CBOR map, and versions are under key 1.",
          "layer": "application",
          "source": "ctap"
        },
        {
          "finding": "verification",
          "ask": "Can it tell who is holding it?",
          "run": "fido info",
          "means": "Not yet. It supports a PIN, but none is set. Whoever finds this key could use it as a second factor, but it cannot confirm its user by itself.",
          "field": "clientPin has three states. True: a PIN is set. False: supported, not set. Missing: not supported.",
          "layer": "contents",
          "source": "ctap",
          "turn": true
        }
      ],
      "needs": [
        "passkey",
        "post-quantum"
      ],
      "roles": [
        [
          "Authenticator",
          "Holds or invokes credential key operations"
        ],
        [
          "Client / platform",
          "Mediates CTAP and WebAuthn"
        ],
        [
          "Relying party",
          "Verifies registration/assertion and its own policy"
        ],
        [
          "Metadata / trust source",
          "Supplies separate device evidence when relevant"
        ]
      ],
      "boundary": "What a key declares is not proof of its maker, its certification or its hardware. This lab registers no passkey.",
      "layers": [
        {
          "name": "Interface",
          "standardConcept": "CTAP over supported transports; WebAuthn client and RP",
          "practitionerQuestion": "Distinguish security key communication from RP sign-in",
          "labScope": "Synthetic CTAP response, no HID"
        },
        {
          "name": "Application",
          "standardConcept": "authenticatorGetInfo; versions, AAGUID and options",
          "practitionerQuestion": "Read declarations; establish feature limits",
          "labScope": "Decode a synthetic CBOR map, no attestation"
        },
        {
          "name": "Cryptography",
          "standardConcept": "Registration and assertion; challenge, RP binding, verification",
          "practitionerQuestion": "Verify WebAuthn evidence under RP policy",
          "labScope": "No registration or assertion executed"
        },
        {
          "name": "Ecosystem",
          "standardConcept": "Metadata, attestations, certification and RP policy",
          "practitionerQuestion": "Resolve identifiers and evaluate evidence separately",
          "labScope": "No metadata lookup, no product attribution"
        }
      ],
      "sources": [
        "ctap"
      ],
      "conclusion": "Almost. It says it can create passkeys, but it cannot yet confirm who is holding it."
    },
    {
      "id": "telecom",
      "mode": "synthetic",
      "kind": "apdu",
      "fixture": "KU/T01",
      "vertical": "Telecom",
      "name": "Subscriber module",
      "print": "SUBSCRIBER",
      "question": "Does a readable profile mean a working subscription?",
      "opening": "A connected device carries this module. You can read a network profile from it. Find out what that is worth.",
      "standard": "File model inspired by UICC and USIM. Fictional files and contents.",
      "transport": "Contact · T=1",
      "atr": "3B800181",
      "application": "subscriber",
      "file": {
        "fid": "E001",
        "object": "profile"
      },
      "objects": [
        {
          "id": "profile",
          "label": "Network profile",
          "tag": "53",
          "value": "lab-network-profile",
          "hex": "00B0000000",
          "limit": "A name in a file. Not a subscription, and not a subscriber identity."
        }
      ],
      "steps": [
        {
          "finding": "transport",
          "ask": "Is anything there?",
          "run": "card connect",
          "means": "A module answered. The chip is the platform. The subscription is something else.",
          "field": "UICC names the platform. USIM names an application on it.",
          "layer": "connection",
          "source": "usim"
        },
        {
          "finding": "subscriber",
          "ask": "Does the subscriber application answer?",
          "run": "app select subscriber",
          "means": "Yes. Its data sits in files, and you must open one before reading it.",
          "field": "Try app read profile now. The card refuses with 6985, because no file is selected.",
          "layer": "application"
        },
        {
          "finding": "file",
          "ask": "Can you open the profile file?",
          "run": "app open profile",
          "means": "The file is open. The card remembers that, so the order of your questions matters.",
          "field": "SELECT by file identifier. Real identifiers are defined in ETSI TS 102 221 and 3GPP TS 31.102.",
          "layer": "contents",
          "source": "uicc"
        },
        {
          "finding": "profile",
          "ask": "What does it say?",
          "run": "app read profile",
          "means": "A profile name that anyone can read. It shows how the module is organised, not that a network will accept it.",
          "field": "On a real USIM the subscriber identity, EF IMSI 6F07, needs a PIN to read. What a card gives freely is rarely the part that matters.",
          "layer": "contents",
          "source": "usim",
          "turn": true
        }
      ],
      "needs": [
        "network"
      ],
      "roles": [
        [
          "UICC / eUICC",
          "Hosts applications or profiles and protected functions"
        ],
        [
          "Device modem / terminal",
          "Uses the selected application to participate in network authentication"
        ],
        [
          "Mobile network operator",
          "Controls subscription and service authorisation"
        ],
        [
          "Provisioning ecosystem",
          "Manages profiles subject to assigned authority"
        ]
      ],
      "boundary": "This lab holds no subscriber identity and authenticates to no network. Only the operator can say whether a subscription is live.",
      "layers": [
        {
          "name": "Platform",
          "standardConcept": "UICC/eUICC; contact interface, application and file hierarchy",
          "practitionerQuestion": "Identify platform/application separately from subscription",
          "labScope": "Synthetic ATR and fictional application"
        },
        {
          "name": "Application",
          "standardConcept": "USIM; dedicated/elementary files and file access conditions",
          "practitionerQuestion": "Recognise selection and file structure, not subscriber identity",
          "labScope": "SELECT an invented EF; READ BINARY returns fictional public bytes"
        },
        {
          "name": "Cryptography",
          "standardConcept": "Network authentication with operator-controlled credentials",
          "practitionerQuestion": "Validate legitimate subscriber authentication via authorised network",
          "labScope": "No authentication, IMSI, secret or network access"
        },
        {
          "name": "Lifecycle",
          "standardConcept": "eSIM remote provisioning; operator and provisioning roles",
          "practitionerQuestion": "Determine whether supported provisioning architecture exists",
          "labScope": "No eUICC profile management"
        }
      ],
      "sources": [
        "uicc",
        "usim",
        "esim"
      ],
      "conclusion": "No. It names a network. It does not prove a subscription."
    },
    {
      "id": "banking",
      "mode": "synthetic",
      "kind": "apdu",
      "fixture": "KU/B01",
      "vertical": "Banking",
      "name": "Payment card",
      "print": "PAYMENT",
      "question": "You can read the payment card. Could you pay with what you read?",
      "opening": "A tap gives you data in the open. Find out why that is not the same as a payment.",
      "standard": "Inspired by EMV. Not an EMV kernel or payment application.",
      "transport": "Contactless",
      "atr": null,
      "application": "payment",
      "record": {
        "sfi": 1,
        "number": 1,
        "objects": [
          "record"
        ]
      },
      "objects": [
        {
          "id": "record",
          "label": "Public payment record",
          "tag": "53",
          "value": "payment-reference",
          "hex": "00B2010C00",
          "limit": "Fictional. No account number, cryptogram or transaction."
        }
      ],
      "steps": [
        {
          "finding": "transport",
          "ask": "Is anything there?",
          "run": "card connect",
          "means": "It answered without contact. So far you know only that something is there.",
          "field": "Many readers present a made-up ATR for contactless cards. Do not read meaning into it.",
          "layer": "connection",
          "source": "pcsc"
        },
        {
          "finding": "payment",
          "ask": "Does the payment application answer?",
          "run": "app select payment",
          "means": "Yes. The terminal and the card can now agree how to proceed.",
          "field": "A real contactless terminal first asks the directory 2PAY.SYS.DDF01 which applications are there.",
          "layer": "application",
          "source": "emvContactless"
        },
        {
          "finding": "record",
          "ask": "What does it give away?",
          "run": "app read record",
          "means": "The same record every time you ask. A payment needs something new: a cryptogram made for that one transaction, which the issuer can check.",
          "field": "In EMV the card produces it through GENERATE AC or, in some contactless kernels, GET PROCESSING OPTIONS. This lab does neither.",
          "layer": "contents",
          "source": "emv",
          "turn": true
        }
      ],
      "needs": [
        "payment"
      ],
      "roles": [
        [
          "Card application",
          "Participates in payment-specific cryptographic operations"
        ],
        [
          "Terminal / kernel",
          "Performs payment protocol processing"
        ],
        [
          "Acquirer / network",
          "Routes transaction and acceptance information"
        ],
        [
          "Issuer",
          "Authorises or rejects under applicable rules"
        ]
      ],
      "boundary": "This lab makes no transaction and holds no card data. Never test with somebody's real payment card.",
      "layers": [
        {
          "name": "Interface",
          "standardConcept": "Contact or contactless transport",
          "practitionerQuestion": "Distinguish transport from payment protocol processing",
          "labScope": "Virtual contactless APDU channel, no reader"
        },
        {
          "name": "Application",
          "standardConcept": "EMV selection, processing options and application records",
          "practitionerQuestion": "Read approved test-profile metadata; distinguish card and terminal roles",
          "labScope": "Invented AID and one synthetic READ RECORD; no real EMV selection"
        },
        {
          "name": "Cryptography",
          "standardConcept": "Transaction-specific evidence and issuer authorisation",
          "practitionerQuestion": "Assess interoperable terminal and issuer/network acceptance",
          "labScope": "No transaction command, cryptogram or payment"
        },
        {
          "name": "Lifecycle",
          "standardConcept": "Issuer personalisation, certification, acceptance and renewal",
          "practitionerQuestion": "Use approved test cards and payment test infrastructure",
          "labScope": "Not implemented"
        }
      ],
      "sources": [
        "emv",
        "emvContactless",
        "pcsc"
      ],
      "conclusion": "No. The card gives the same record every time, and a payment needs something new each time."
    },
    {
      "id": "government",
      "mode": "synthetic",
      "kind": "apdu",
      "fixture": "KU/G01",
      "vertical": "Government",
      "name": "Electronic identity card",
      "print": "IDENTITY",
      "question": "The card names its issuer. Should you believe it?",
      "opening": "A citizen presents an electronic identity card. It tells you who issued it. Decide what that is worth.",
      "standard": "Generic electronic identity. No national scheme, eIDAS or qualified status.",
      "transport": "Contact · T=1",
      "atr": "3B800181",
      "application": "public-service",
      "objects": [
        {
          "id": "schema",
          "label": "Claim type",
          "tag": "53",
          "value": "public-service-claim",
          "hex": "80CA000100",
          "limit": "Fictional. Contains no personal data."
        },
        {
          "id": "issuer",
          "label": "Named issuer",
          "tag": "54",
          "value": "issuer.example.invalid",
          "hex": "80CA000200",
          "limit": "A name the card supplied. No signature or trust list supports it."
        }
      ],
      "steps": [
        {
          "finding": "transport",
          "ask": "Is anything there?",
          "run": "card connect",
          "means": "A card answered. Nothing about identity yet.",
          "field": "Many real electronic identity cards ask for a password-based secure channel before they reveal anything more.",
          "layer": "connection",
          "source": "pace"
        },
        {
          "finding": "public-service",
          "ask": "Does the identity application answer?",
          "run": "app select public-service",
          "means": "Yes. You know what to ask next, but not whom to trust.",
          "field": "Real schemes define their own application names. This lab includes none of them.",
          "layer": "application"
        },
        {
          "finding": "schema",
          "ask": "What kind of claim does it hold?",
          "run": "app read schema",
          "means": "A claim type, with no personal data. A service should ask for no more than it needs.",
          "field": "Working out the smallest useful claim is a design decision, made before anyone reads a card.",
          "layer": "contents"
        },
        {
          "finding": "issuer",
          "ask": "Who says so?",
          "run": "app read issuer",
          "means": "It names an issuer, but nothing signed supports the name. Anyone could write this. Trust starts with a signature you can check against a list you already trust.",
          "field": "In the EU, member states publish signed trusted lists for this purpose.",
          "layer": "contents",
          "source": "eutl",
          "turn": true
        }
      ],
      "needs": [
        "service"
      ],
      "roles": [
        [
          "Credential / holder",
          "Carries or presents authorised identity evidence"
        ],
        [
          "Issuing authority",
          "Establishes claims and lifecycle"
        ],
        [
          "Relying public service",
          "Evaluates required attributes and assurance"
        ],
        [
          "Trust framework",
          "Defines recognition, verification and applicable service policy"
        ]
      ],
      "boundary": "This lab follows no national scheme and holds no personal data. It says nothing about legal recognition.",
      "layers": [
        {
          "name": "Interface",
          "standardConcept": "Contact/contactless eID hardware and middleware",
          "practitionerQuestion": "Distinguish reader communication from recognition of a national scheme",
          "labScope": "Synthetic contact channel"
        },
        {
          "name": "Application",
          "standardConcept": "Scheme-specific identity attributes and signing functions",
          "practitionerQuestion": "Determine what claims and assurance policy a service actually needs",
          "labScope": "Invented public claim schema and unsigned issuer hint"
        },
        {
          "name": "Cryptography",
          "standardConcept": "Issuer proof, holder binding, signature validation and status",
          "practitionerQuestion": "Validate trust chain, scope, consent and applicable policy",
          "labScope": "No proof, personal data or qualified signing status"
        },
        {
          "name": "Ecosystem",
          "standardConcept": "Physical eID can complement a wallet; issuer, wallet and RP roles",
          "practitionerQuestion": "Evaluate recognition and lifecycle, not just card integration",
          "labScope": "EUDI architecture primer; no compliance assertion"
        }
      ],
      "sources": [
        "eudi",
        "vc",
        "pace",
        "eutl"
      ],
      "conclusion": "Not on its word alone. The name is a claim until a signature supports it."
    },
    {
      "id": "wallets",
      "mode": "synthetic",
      "kind": "wallet",
      "fixture": "KU/W01",
      "vertical": "Digital wallet",
      "name": "Digital claim",
      "print": "CLAIM",
      "question": "The claim looks right. What is missing?",
      "opening": "Someone presents a digital training certificate from their phone. Every field is filled in. Look for what is not there.",
      "standard": "Roles from W3C Verifiable Credentials and EUDI. Deliberately unsigned, so not a valid credential.",
      "transport": "Structured data · not a card",
      "claim": {
        "type": "TrainingCompletionExample",
        "issuer": "https://issuer.example.invalid",
        "claim": "training-completion",
        "proofPresent": false
      },
      "steps": [
        {
          "finding": "transport",
          "ask": "What have you been given?",
          "run": "card connect",
          "means": "Structured data, not a chip. A wallet may keep keys in secure hardware, but the data alone cannot show that.",
          "field": "Different technology, same method: what is claimed, by whom, and how would you check?",
          "layer": "connection"
        },
        {
          "finding": "claim",
          "ask": "What does it claim?",
          "run": "wallet inspect",
          "means": "It claims a completed course and names an issuer. It is easy to read and just as easy to type.",
          "field": "Issuer, holder and verifier are separate roles. Know which one you are.",
          "layer": "contents",
          "source": "vc"
        },
        {
          "finding": "proof",
          "ask": "Who signed it?",
          "run": "wallet inspect",
          "means": "Nobody. Without a proof this is only a statement. You cannot check who made it or whether it was changed.",
          "field": "W3C names two ways to secure a verifiable credential: an embedded proof, or an enveloping proof.",
          "layer": "key",
          "source": "vc",
          "turn": true
        }
      ],
      "needs": [
        "claim"
      ],
      "roles": [
        [
          "Issuer",
          "Makes claims linked to a subject"
        ],
        [
          "Holder / wallet",
          "Stores or presents credentials under the applicable protocol"
        ],
        [
          "Verifier",
          "Checks proof and decides acceptance"
        ],
        [
          "Secure hardware (optional)",
          "May protect keys; does not itself make the claim true"
        ]
      ],
      "boundary": "This is not a valid credential, by design. It says nothing about any real wallet.",
      "layers": [
        {
          "name": "Carrier",
          "standardConcept": "Wallet software, possibly backed by secure hardware",
          "practitionerQuestion": "Distinguish claim presentation from hardware transport",
          "labScope": "Unsigned local JSON object"
        },
        {
          "name": "Application",
          "standardConcept": "Issuer, holder, verifier; credential and presentation",
          "practitionerQuestion": "Identify what is claimed and by whom",
          "labScope": "Fictional claim; no standard VC or presentation encoded"
        },
        {
          "name": "Cryptography",
          "standardConcept": "Issuer proof, holder binding, selective disclosure and status",
          "practitionerQuestion": "Evaluate proof, trust policy and freshness independently",
          "labScope": "No proof or selective-disclosure algorithm"
        },
        {
          "name": "Ecosystem",
          "standardConcept": "Service acceptance and privacy requirements",
          "practitionerQuestion": "Establish actual format and supported exchange protocol",
          "labScope": "Architecture only; not an eIDAS assessment"
        }
      ],
      "sources": [
        "vc",
        "eudi"
      ],
      "conclusion": "A signature. The claim can be read, but nobody vouches for it."
    }
  ]
};if(typeof module!=="undefined"&&module.exports)module.exports=catalog;else root.KUCatalog=catalog;})(globalThis);
