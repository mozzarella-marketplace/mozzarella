export const heMessages = {
  app: {
    title: "מוצרלה",
    description: "לומדים לתכנת דרך שיחה עם לקוחות ופתרון בעיות מהעולם האמיתי",
    error: {
      title: "לא ניתן לטעון את העמוד כרגע",
      description: "ייתכן שיש תקלה זמנית. נסה שוב בעוד רגע.",
      retry: "נסה שוב",
    },
  },
  login: {
    brandName: "מוצרלה",
    form: {
      classCode: "קוד כיתה",
      codeLengthHint: "4 תווים",
      studentCode: "קוד תלמיד",
      submit: "מתחילים לפתור בעיות",
      submitting: "מתחברים...",
    },
    validation: {
      required: "שדה חובה",
      length: "קוד בעל 4 תווים",
      format: "מספרים ואותיות A-F בלבד",
    },
  },
  auth: {
    logout: {
      submit: "התנתקות",
      submitting: "מתנתקים...",
      unavailable: "לא ניתן להשלים את ההתנתקות כרגע. נסו שוב.",
    },
    login: {
      invalidInput: "מזהה משתמש וכיתה חייבים להכיל בדיוק ארבע תווים",
      invalidCredentials: "קוד הכיתה או קוד התלמיד שגויים",
      unavailable: "התחברות אינה זמינה כרגע",
    },
  },
  brand: {
    copyright: "© מוצרלה (Mozzarella) • ערך קודם קוד",
  },
  navigation: {
    label: "ניווט ראשי",
    marketplace: "מרקטפלייס",
    factoryShop: "חנות המפעל",
  },
  factoryShop: {
    comingSoon: "בקרוב",
    headline: "משהו טוב מתבשל כאן",
  },
  marketplace: {
    status: "המרקטפלייס פתוח",
    opportunities: (count: number) => `• ${count} הזדמנויות פעילות`,
    title: "לקוחות מחכים לפתרונות שלך",
    subtitle: "מוצאים בעיה. מדברים עם הלקוח. בונים פתרון.",
    searchLabel: "חיפוש לקוחות",
    searchPlaceholder: "חיפוש לקוח או תחום עניין…",
    filtersLabel: "סינון לפי תחום",
    allFilter: (count: number) => `הכל (${count})`,
    categories: {
      smallBusiness: "עסקים קטנים",
      ticketingSystems: "מערכות כרטיסים",
      managementAndData: "ניהול ונתונים",
    },
    basilLeaves: (count: number) => `${count} עלי בזיליקום`,
    customerByline: (role: string, businessName: string, city: string) =>
      `${role}, ${businessName} • ${city}`,
    quoted: (text: string) => `״${text}״`,
    difficulty: {
      beginner: "מתחילים",
      intermediate: "מתקדמים",
      advanced: "מנוסים",
    },
    talkAction: (name: string) => `לדבר עם ${name}`,
    loading: "הלקוחות נטענים…",
    emptyState: {
      title: "אין כרגע לקוחות זמינים",
      description: "לקוחות חדשים יצטרפו בקרוב. כדאי לחזור לכאן מאוחר יותר.",
    },
    searchEmptyState: {
      title: "לא נמצאו לקוחות",
      description: "אפשר לנסות מילת חיפוש או תחום אחרים.",
    },
    intro: {
      label: "ברוכים הבאים למוצרלה",
      title: "קודם אנשים. אחר כך קוד.",
      description:
        "פוגשים לקוח מדומה, מגלים בשיחה מה הוא באמת צריך, ובונים פתרון בקוד.",
      skip: "ישר ללקוחות",
      pause: "השהיית האנימציה",
      resume: "המשך האנימציה",
      continue: "בואו נכיר לקוחות",
      customerName: "נועה",
      customerRole: "בעלת פיצרייה",
      developerName: "אתם",
      developerRole: "המפתחים",
      customerMessage: "אני כל הזמן מתבלבלת בחשבון…",
      developerMessage: "מה צריך לחשב בכל הזמנה?",
      insight: "הבנתי! מחיר × כמות.",
      need: "מה באמת צריך?",
      result: "בדיוק מה שהייתי צריכה!",
      codeLabel: "מהרעיון לקוד",
      code: "total = price * quantity;",
      resultLabel: "בעיה אמיתית. פתרון שלכם.",
      steps: [
        {
          label: "פוגשים",
          title: "הכול מתחיל בשיחה.",
          description: "פוגשים לקוח. שואלים. מקשיבים.",
        },
        {
          label: "מגלים",
          title: "ופתאום, הכול מתחבר.",
          description: "מגלים את הבעיה שבאמת צריך לפתור.",
        },
        {
          label: "פותרים",
          title: "עכשיו לקוד יש משמעות.",
          description: "הופכים את מה שהבנתם לפתרון שעובד.",
        },
      ],
    },
    pedagogy: {
      label: "עקרון פדגוגי מנחה",
      quote:
        "״לא כותבים קוד סתם. מדברים עם הלקוח, מגלים מה הוא באמת צריך, ופותרים לו את הבעיה.״",
      waitingCount: (count: number) => `${count} לקוחות ממתינים לשיחה`,
    },
  },
  conversation: {
    api: {
      invalidRequest: "ההודעה אינה תקינה",
      notFound: "הלקוח אינו זמין",
      unavailable: "השיחה אינה זמינה כרגע. נסו שוב בעוד רגע.",
      dailyLimit: (count: number) =>
        `הגעתם למכסת ${count} ההודעות היומית. אפשר להמשיך מחר.`,
    },
    title: (customerName: string) => `שיחה עם ${customerName}`,
    empty: (customerName: string) =>
      `ספרו ל${customerName} מה תרצו להבין על הבעיה.`,
    placeholder: (customerName: string) => `כתבו הודעה ל${customerName}...`,
    inputLabel: "הודעה ללקוח",
    aiDisclaimer: "בינה מלאכותית עלולה לטעות — בדיוק כמו בני אדם.",
    send: "שליחה",
    sending: "שולחים...",
    waiting: "הלקוח חושב...",
    error: "לא ניתן לשלוח את ההודעה. נסו שוב.",
    dailyLimit: (count: number) =>
      `הגעתם למכסת ${count} ההודעות היומית. אפשר להמשיך מחר.`,
  },
  userStory: {
    api: {
      invalidRequest: "בקשת השמירה אינה תקינה",
      notFound: "הלקוח אינו זמין",
      unavailable: "נדרשת התחברות או ששירות ההתחברות אינו זמין",
      saveFailed: "לא ניתן לשמור את סיפור המשתמש כרגע",
    },
    title: (customerName: string) => `מה הבנתי מ${customerName} עד כה`,
    label: "סיפור המשתמש",
    placeholder: (customerName: string) =>
      `כתבו כאן את סיפור המשתמש שגיבשתם עם ${customerName}...`,
    retry: "השמירה נכשלה, ניסיון נוסף",
    status: {
      idle: "אין תוכן לשמירה",
      pending: "שינויים ממתינים לשמירה",
      saving: "שומר...",
      saved: "נשמר בהצלחה",
      error: "שמירה נכשלה",
    },
    editor: {
      toolbar: "עיצוב טקסט",
      bold: "מודגש",
      italic: "נטוי",
      underline: "קו תחתון",
      strike: "קו חוצה",
      changeAlignment: (alignment: string) =>
        `שינוי יישור טקסט (כרגע: ${alignment})`,
      alignments: {
        start: "יישור לתחילת השורה",
        center: "מרכוז",
        end: "יישור לסוף השורה",
        justify: "יישור לשני הצדדים",
      },
      textStyles: {
        fontFamily: {
          label: "גופן",
          options: { default: "גופן רגיל", serif: "סריף", mono: "קוד" },
        },
        fontSize: {
          label: "גודל טקסט",
          options: {
            small: "קטן",
            default: "גודל רגיל",
            large: "גדול",
            huge: "ענק",
          },
        },
        color: {
          label: "צבע טקסט",
          options: {
            default: "צבע רגיל",
            primary: "כחול כהה",
            red: "אדום",
            green: "ירוק",
            brown: "חום",
          },
        },
      },
    },
  },
  productTip: {
    label: "חשיבה מוצרית",
    actionLabel: "נסו עכשיו:",
    loading: "הטיפ נטען…",
    empty: "אין כרגע טיפים זמינים. כדאי לחזור לכאן מאוחר יותר.",
    error: "לא הצלחנו לטעון טיפ.",
    retry: "ניסיון נוסף",
    api: {
      invalidRequest: "הבקשה אינה תקינה",
      unavailable: "נדרשת התחברות או ששירות ההתחברות אינו זמין",
      deliveryFailed: "לא ניתן לטעון טיפ כרגע",
    },
  },
} as const;

export type Messages = typeof heMessages;
