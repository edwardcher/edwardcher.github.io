(function(root){const catalog={
  "schema": "keyunfold.catalog.v2",
  "release": "0.3.0-alpha.3",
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
    }
  },
  "needs": [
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
          "means": "Something answered, and it speaks T=1. That is all. Four other cards in this lab give exactly the same answer, so it cannot tell you who made this one.",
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
          "means": "It says it can sign with P-256, a current algorithm. It does not mention a post-quantum one. This is a claim, not a demonstration.",
          "field": "An algorithm list describes software. It says nothing about whether a key exists.",
          "layer": "contents"
        },
        {
          "finding": "credential",
          "ask": "Then where is its credential?",
          "run": "app read credential",
          "means": "Nowhere. The application is installed and says it can sign, but nothing is enrolled. This card is able, not ready.",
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
      "conclusion": "Do not replace them yet. Certificate sign-in is within reach: have one spare card enrolled, then test it. Passkeys would need something else."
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
          "means": "Yes. It signed a new random challenge, and the signature matches the enrolled key. Changing one bit makes the check fail. A copied credential could not do this.",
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
      "conclusion": "Enough to start a pilot, not to trust it alone. The card has done its part. Your issuer, computers and policies still have to do theirs."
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
          "means": "Five documented questions, five refusals. Stop here. Trying names at random would be probing, not discovery. Ask whoever issued it.",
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
          "means": "An authenticator answered. It uses CTAP messages, not card commands.",
          "field": "Over NFC, a real security key can also be selected like a card application.",
          "layer": "connection",
          "source": "ctap"
        },
        {
          "finding": "passkey",
          "ask": "Which passkey versions does it speak?",
          "run": "fido info",
          "means": "FIDO2, so it can create passkeys. Buyers often stop reading here.",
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
      "conclusion": "Almost. Set a PIN when you hand it over. Then test it with your identity provider."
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
      "conclusion": "No. The profile is only a name. Ask the operator to authenticate a test profile on its network."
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
          "means": "It answered without contact. There is no ATR to read, because contactless cards start differently.",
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
      "conclusion": "No. What you read stays the same, and a payment never does. Test with approved cards and a certified terminal."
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
      "conclusion": "Not on its word alone. Get the scheme's trust list, and check a signature against it."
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
      "conclusion": "A signature. Ask the holder for a signed version before you act on it."
    }
  ]
};if(typeof module!=="undefined"&&module.exports)module.exports=catalog;else root.KUCatalog=catalog;})(globalThis);
