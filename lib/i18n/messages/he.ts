export const heMessages = {
  app: {
    title: "מוצרלה",
    description: "לומדים לתכנת דרך פתרון בעיות מהעולם",
    loading: "העמוד נטען…",
    error: {
      title: "לא ניתן לטעון את העמוד כרגע",
      description: "ייתכן שיש תקלה זמנית. נסה שוב בעוד רגע.",
      retry: "נסה שוב",
    },
    notFound: {
      title: "העמוד לא נמצא",
      description: "נראה שהעמוד שחיפשת לא קיים או הועבר למקום אחר.",
      backToTownSquare: "חזרה לכיכר העיר",
    },
  },
  login: {
    form: {
      schoolCode: "קוד בית־ספר",
      codeLengthHint: "4 תווים",
      personalCode: "קוד אישי",
      submit: "התחברות",
      submitting: "מתחברים...",
    },
    validation: {
      required: "שדה חובה",
      length: "קוד בעל 4 תווים",
      format: "מספרים ואותיות A-F בלבד",
    },
  },
  admin: {
    title: "קרון השליטה",
    createSchool: "צור בית ספר",
    newSchool: "בית ספר חדש",
    newSchoolDescription:
      "מתחילים עם כמה פרטים פשוטים, ומכאן אפשר לצרף מורים ותלמידים",
    newSchoolNextStep: "לאחר היצירה ייפתח עמוד הניהול של בית הספר",
    schoolName: "שם בית הספר",
    schoolNamePlaceholder: "למשל, תיכון עירוני א׳",
    schoolCity: "עיר",
    schoolCityPlaceholder: "למשל, תל אביב",
    editSchool: "עריכת פרטי בית ספר",
    saveSchool: "שמירה",
    cancel: "ביטול",
    newAccount: "חדש",
    createTeachers: "הוספת מורים",
    createStudents: "הוספת תלמידים",
    addTeachers: "הוסף מורים",
    addStudents: "הוסף תלמידים",
    createAccountsDescription: "אפשר ליצור חשבון אחד או כמה חשבונות בבת אחת",
    accountCount: "מספר החשבונות ליצירה",
    accountCountHint: (max: number) =>
      `אפשר ליצור בין 1 ל־${max} חשבונות בכל קבוצה.`,
    batchRemaining: (role: "teacher" | "student", count: number) =>
      count === 1
        ? `נותר חשבון ${role === "teacher" ? "מורה" : "תלמיד"} אחד להשלמה.`
        : `נותרו ${count} חשבונות ${role === "teacher" ? "מורים" : "תלמידים"} להשלמה.`,
    resumeBatch: "המשך יצירת הקבוצה",
    discardBatch: "ביטול יתרת הקבוצה",
    discardBatchConfirm:
      "לבטל את יצירת החשבונות שנותרו? חשבונות שכבר נוצרו יישארו, וחשבונות שיצירתם החלה יופיעו להשלמה.",
    batchStorageFailure:
      "לא ניתן לשמור את פרטי הבקשה בדפדפן. לא ניתן להתחיל או להמשיך את היצירה.",
    working: "הפעולה מתבצעת…",
    schools: "בתי ספר",
    noSchools: "עדיין אין בתי ספר. אפשר ליצור את בית הספר הראשון.",
    schoolSearch: "חיפוש בתי ספר",
    schoolSearchPlaceholder: "חיפוש לפי שם, עיר או קוד",
    schoolSort: "מיון בתי ספר",
    schoolSortDefault: "סדר ברירת מחדל",
    schoolSortName: "לפי שם (סדר אלפבתי)",
    schoolSortCity: "לפי עיר (סדר אלפבתי)",
    schoolSortTeachers: "הכי הרבה מורים",
    schoolSortStudents: "הכי הרבה תלמידים",
    noSchoolsMatch: "לא נמצאו בתי ספר התואמים לחיפוש.",
    teachers: "מורים",
    students: "תלמידים",
    teacherCount: (count: number) => `${count} מורים`,
    studentCount: (count: number) =>
      count === 1 ? "תלמיד אחד" : `${count} תלמידים`,
    noTeachers: "עדיין אין מורים בבית הספר.",
    noStudents: "עדיין אין תלמידים בבית הספר.",
    retryTeacher: "השלמת יצירת מורה",
    pendingTeacher:
      "יצירת החשבון טרם הושלמה. אפשר להשלים אותה בלי ליצור חשבון נוסף.",
    retryStudent: "השלמת יצירת תלמיד",
    pendingStudent:
      "יצירת חשבון התלמיד טרם הושלמה. אפשר להשלים אותה בלי ליצור חשבון נוסף.",
    distributionHint:
      "קודים אלה מאפשרים גישה לחשבון. יש להעביר אותם רק למורה בערוץ מאובטח.",
    studentDistributionHint:
      "קוד זה מאפשר גישה לחשבון. יש להעביר אותו רק לתלמיד בערוץ מאובטח.",
    copyCode: "העתקת הקוד",
    copySchoolCode: "העתקת קוד בית הספר",
    copyPersonalCode: "העתקת הקוד האישי",
    copyCodesForSharing: "העתקת פרטי התחברות",
    copied: "הועתק ללוח",
    copiedDetails: "פרטי ההתחברות הועתקו",
    copyFailed: "לא ניתן להעתיק ללוח.",
    close: "סגירה",
    invalidRequest: "בקשת היצירה אינה תקינה.",
    accessDenied: "אין הרשאה לבצע פעולה זו.",
    schoolNotFound: "בית הספר לא נמצא.",
    conflict: "קיימת התנגשות בחשבון. לא בוצע שינוי בחשבון הקיים.",
    retryFailure:
      "הפעולה לא הושלמה. ייתכן שחלק מהיצירה כבר בוצע; נסו שוב כדי להשלים אותה ללא כפילויות.",
    schoolCreated: "בית הספר נוצר בהצלחה.",
    teacherCreated: "חשבון המורה נוצר בהצלחה.",
    studentCreated: "חשבון התלמיד נוצר בהצלחה.",
    manageSchool: "ניהול בית הספר",
    role: "תפקיד",
    teacherRole: "מורה",
    studentRole: "תלמיד",
    self: "אני",
    cannotRemoveSelf: "לא ניתן למחוק את החשבון שלך.",
    removeAccount: "מחיקת חשבון",
    removeAccountByRole: {
      teacher: "מחיקת חשבון מורה",
      student: "מחיקת חשבון תלמיד",
    },
    removeConfirm: (code: string) =>
      `למחוק לצמיתות את החשבון ${code} ואת כל היסטוריית הלמידה שלו? לא ניתן לבטל פעולה זו.`,
    accountNotFound: "בית הספר או החשבון לא נמצאו.",
    exportSpreadsheet: "הורדת קובץ Excel",
    exportPdf: "הדפסה / שמירה כ־PDF",
    exportFailed: "לא ניתן לייצא את הרשימה. נסו שוב.",
    credentialsWarning:
      "הרשימה מכילה קודי התחברות אישיים. יש לשמור ולהעביר אותה רק בערוץ מאובטח.",
    cardCredentialsWarning: "פרטי התחברות אישיים — יש לשמור בפרטיות.",
    welcomeMessage: (url: string, schoolCode: string, personalCode: string) =>
      `ברוכים הבאים למוצרלה!\n${url}\n\n*קוד בית־ספר:* ${schoolCode}\n*קוד אישי:* ${personalCode}`,
  },
  teacher: {
    invalidRequest: "בקשת היצירה אינה תקינה.",
    accessDenied: "נדרשת התחברות כמורה.",
    conflict: "קיימת התנגשות בחשבון. לא בוצע שינוי בחשבון הקיים.",
    retryFailure:
      "היצירה נעצרה. ייתכן שחלק מהחשבונות כבר נוצרו; אפשר להמשיך בלי ליצור כפילויות.",
  },
  auth: {
    sessionExpired:
      "ההתחברות פגה. פתחו את עמוד ההתחברות בלשונית חדשה, התחברו לאותו חשבון ונסו שוב. אין לרענן את העמוד כדי לא לאבד עבודה שלא נשמרה.",
    profile: {
      label: "הפרופיל שלי",
      avatarHeading: "הפרופיל שלי",
      buyDarkMode: "רכישת מצב כהה",
      replayIntro: "צפייה חוזרת בהקדמה",
    },
    logout: {
      submit: "התנתקות",
      submitting: "מתנתקים...",
      unavailable: "לא ניתן להשלים את ההתנתקות כרגע. נסו שוב.",
    },
    login: {
      invalidInput: "קוד בית הספר והקוד האישי חייבים להכיל בדיוק ארבע תווים",
      invalidCredentials: "קוד בית הספר או הקוד האישי שגויים",
      unavailable: "התחברות אינה זמינה כרגע",
    },
  },
  brand: {
    copyright: (year: number) => `© ${year} מוצרלה (Mozzarella) • ערך קודם קוד`,
  },
  navigation: {
    label: "ניווט ראשי",
    breadcrumbs: "נתיב ניווט",
    townSquare: "כיכר העיר",
    factoryShop: "חנות המפעל",
    homeOffice: "המשרד הביתי",
    controlCar: "קרון השליטה",
  },
  homeOffice: {
    title: "המשרד הביתי",
    description: "כל הלקוחות והפתרונות שלך במקום אחד",
    inProgressCount: (count: number) =>
      count === 1 ? "משימה אחת בתהליך" : `${count} משימות בתהליך`,
    completedCount: (count: number) =>
      count === 1 ? "משימה אחת הושלמה" : `${count} משימות הושלמו`,
    inProgress: "על השולחן",
    completed: "בתיק העבודות",
    continue: "המשך עבודה",
    noProgress: "אין כרגע משימות על השולחן.",
    noCompleted: "משימות שהושלמו יופיעו כאן.",
    emptyTitle: "המשרד שלך מחכה ללקוח הראשון",
    emptyDescription: "אפשר להכיר לקוחות בכיכר העיר ולהתחיל לעבוד על פתרון.",
    findCustomers: "לכיכר העיר",
    findNewCustomer: "מציאת לקוח בכיכר העיר",
  },
  factoryShop: {
    description: "מעצבים דמות אישית ומתבלים ברטבים סודיים ליצירת חוויה ייחודית",
    balanceLabel: "בצנצנת הפסטו",
    previewHeading: "הדמות שלי",
    activeSauce: (name: string) => `הרוטב שלי: ${name}`,
    catalogHeading: "בחירת פריטים",
    categoryLabel: "קטגוריות פריטים",
    accessoryCategoryLabel: "קטגוריות אביזרים",
    categories: {
      body: "דמויות",
      eyes: "עיניים",
      mouth: "הבעות",
      accessories: "אביזרים",
      sauces: "רטבים סודיים",
    },
    accessoryGroups: {
      eyewear: "משקפיים",
      ears: "אוזניים",
      facialHair: "שיער פנים",
    },
    none: "ללא",
    noAccessoryInGroup: (group: string) => `ללא ${group}`,
    noSauce: "ללא רוטב",
    darkMode: "מצב כהה",
    appearanceError: "שמירת מצב התצוגה נכשלה. אפשר לנסות שוב.",
    appearanceApi: {
      invalidRequest: "בקשת השמירה אינה תקינה",
      unavailable: "נדרשת התחברות או ששירות ההתחברות אינו זמין",
      saveFailed: "לא ניתן לשמור את מצב התצוגה כרגע",
      notOwned: "יש לרכוש את הפריט לפני השימוש בו",
    },
    items: {
      body: {
        mozzarella: "מוצרלה",
        pizza: "פיצה",
        basil: "בזיליקום",
        tomato: "עגבנייה",
      },
      eyes: {
        bright: "פקוחות",
        relaxed: "רגועות",
        happy: "שמחות",
      },
      mouth: {
        smile: "חיוך",
        grin: "צחקוק",
        calm: "רגוע",
        surprised: "מופתע",
      },
      accessories: {
        glasses: "משקפיים",
        headphones: "אוזניות",
        earrings: "עגילים",
        mustache: "שפם",
      },
    },
    selectItem: (name: string) => `בחירת ${name}`,
    removeItem: (name: string) => `הסרת ${name}`,
    buyItem: (name: string, price: number) =>
      `רכישת ${name} ב־${price} עלי בזיליקום`,
    buy: "רכישה",
    purchasePrice: (price: number) => `רכישה ב־${price}`,
    buying: "הרכישה מתבצעת…",
    cancel: "ביטול",
    close: "סגירה",
    confirmTitle: (name: string) => `רכישת ${name}`,
    confirmDescription: (name: string, price: number) =>
      `לרכוש את הפריט ״${name}״ בעבור ${price} עלי בזיליקום?`,
    remainingBalance: (balance: number) =>
      `לאחר הרכישה יישארו בצנצנת הפסטו ${balance} עלי בזיליקום.`,
    insufficientTitle: "אין מספיק בזיליקום בצנצנת הפסטו",
    insufficientPrice: (name: string, price: number) =>
      `הפריט ״${name}״ עולה ${price} עלי בזיליקום.`,
    insufficientShortfall: (shortfall: number) =>
      `יש לאסוף ${shortfall} עלי בזיליקום נוספים למימוש הרכישה.`,
    collectLeaves: "לאיסוף בזיליקום",
    purchaseFailed: "הרכישה נכשלה. אפשר לנסות שוב.",
    insufficientBalance: "אין מספיק עלי בזיליקום לרכישה.",
    avatarSummary: (
      body: string,
      eyes: string,
      mouth: string,
      accessories: string[],
    ) =>
      `הדמות שלי: ${body}, עיניים ${eyes}, הבעה ${mouth}, אביזרים: ${
        accessories.length ? accessories.join(" ו־") : "ללא"
      }.`,
    status: {
      error: "שמירת המראה נכשל. אפשר לנסות שוב.",
      retry: "ניסיון נוסף",
    },
    api: {
      invalidRequest: "בקשת השמירה אינה תקינה",
      unavailable: "נדרשת התחברות או ששירות ההתחברות אינו זמין",
      saveFailed: "לא ניתן לשמור את המראה כרגע",
      notOwned: "יש לרכוש את הפריט לפני השימוש בו",
    },
  },
  townSquare: {
    status: "השוק פתוח למסחר",
    title: (count?: number) =>
      count === undefined
        ? "לקוחות מחכים לפתרונות שלך"
        : count === 1
          ? "לקוח אחד מחכה לפתרון שלך"
          : `${count} לקוחות מחכים לפתרונות שלך`,
    curriculumTitle: (count?: number) =>
      count === undefined
        ? "לקוחות מחכים לתלמידים שלך"
        : count === 1
          ? "לקוח אחד מחכה לתלמידים שלך"
          : `${count} לקוחות מחכים לתלמידים שלך`,
    allCompletedTitle: "כל המשימות הושלמו!",
    searchLabel: "חיפוש לקוחות",
    searchPlaceholder: "חיפוש לקוח או תחום עניין…",
    sortControlLabel: (sort: string) => `מיון לקוחות: ${sort}`,
    sortDefault: "סדר ברירת מחדל",
    sortRewardAscending: "קל קודם",
    sortRewardDescending: "רווחי קודם",
    filtersLabel: "סינון לפי תחומי עניין",
    curriculumFiltersLabel: "סינון לפי מיומנויות תכנות",
    curriculumTopic: "נושא לימוד",
    allCurriculumTopics: "כל הנושאים",
    curriculumCutoff: "החומר שנלמד עד",
    noCurriculumCutoff: "כל רמות הלימוד",
    curriculumUnreviewed: "הסיווג הלימודי טרם נבדק",
    curriculumUnreviewedHeading: "לקוחות שהסיווג הלימודי שלהם טרם נבדק",
    allFilter: (count: number) => `הכל (${count})`,
    basilLeaves: (count: number) => `${count} עלי בזיליקום`,
    customerByline: (role: string, businessName: string, city: string) =>
      `${role}, ${businessName} • ${city}`,
    talkAction: (name: string) => `לדבר עם ${name}`,
    started: "כבר התחלתי",
    continueAction: (name: string) => `המשך המשימה עם ${name}`,
    completed: "הושלם",
    review: "לצפייה ולמידה",
    reviewAction: (name: string) => `צפייה במשימה שהושלמה עם ${name}`,
    loading: "הלקוחות נטענים…",
    emptyState: {
      title: "אין כרגע לקוחות זמינים",
      description: "לקוחות חדשים יצטרפו בקרוב. כדאי לחזור לכאן מאוחר יותר.",
      completedDescription: "אפשר לצפות במשימות שהושלמו במשרד הביתי.",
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
      skip: "לכיכר העיר",
      pause: "השהיית האנימציה",
      resume: "המשך האנימציה",
      continue: "בואו נכיר לקוחות",
      saveFailed: "לא הצלחנו לשמור שצפיתם בהקדמה. אפשר לנסות שוב.",
      continueWithoutSaving: "להמשיך בלי לשמור",
      customerName: "ליבי",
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
          title: "עכשיו הקוד מספק ערך.",
          description: "הופכים את מה שהבנתם לפתרון שעובד.",
        },
      ],
    },
    pedagogy: {
      quote: "קוד הוא עול. הערך שהוא מייצר הוא נכס.",
      attribution: "קורי דוקטורוב, עיתונאי וסופר מדע בדיוני",
      waitingCount: (count: number) => `${count} לקוחות ממתינים לך`,
      waitingCountForStudents: (count: number) =>
        `${count} לקוחות ממתינים לתלמידים שלך`,
    },
  },
  conversation: {
    api: {
      invalidRequest: "ההודעה אינה תקינה",
      notFound: "הלקוח אינו זמין",
      sessionClosed: "המשימה נסגרה ולא ניתן לערוך אותה.",
      conversationCompleted: "השיחה הסתיימה כי המשימה הושלמה.",
      versionAlreadySubmitted:
        "הגרסה כבר נשלחה. יש לרענן את העמוד כדי לראות את המשוב.",
      versionAfterSuccess: "המשימה הושלמה ואי אפשר לשלוח גרסאות קוד נוספות.",
      unavailable: "השיחה אינה זמינה כרגע. נסו שוב בעוד רגע.",
      dailyLimit: (count: number) =>
        `הגעתם למכסה היומית של ${count} הודעות והגשות קוד. אפשר להמשיך מחר.`,
      inputTooLarge:
        "הבקשה כוללת יותר מדי תוכן לשיחה אחת. כדאי לקצר את ההודעה או את הקבצים.",
    },
    title: (customerName: string) => `שיחה עם ${customerName}`,
    empty: (customerName: string) =>
      `ספרו ל${customerName} מה תרצו להבין על הבעיה.`,
    placeholder: (customerName: string) => `כתבו הודעה ל${customerName}...`,
    inputLabel: "הודעה ללקוח",
    aiDisclaimer: "בינה מלאכותית עלולה לטעות — כמעט כמו בני אדם.",
    send: "שליחה",
    sending: "שולחים...",
    waiting: "הלקוח חושב...",
    completed: (customerName: string, coins: number) =>
      `${customerName} מרוצה! המשימה הושלמה וזכיתם ב־${coins} עלי בזיליקום.`,
    completedPreviously: (customerName: string) =>
      `${customerName} מרוצה! המשימה הושלמה.`,
    findNextCustomer: "למציאת לקוח נוסף",
    error: "לא ניתן לשלוח את ההודעה. נסו שוב.",
    version: {
      action: "שליחת גרסת קוד",
      title: (customerName: string) => `שליחת גרסת קוד ל${customerName}`,
      submissionPrompt: (customerName: string) =>
        `מוכנים לשלוח את הגרסה שלכם ל${customerName}?`,
      description:
        "הדביקו כאן את הקוד או העלו את קבצי הפתרון. הלקוח לא קורא קוד, אבל יכול להגיב לתוצאה.",
      inputLabel: (number: number) => `קוד קובץ ${number}`,
      filenameLabel: "שם הקובץ",
      fileNumber: (number: number) => `קובץ ${number}`,
      filesTabs: "קבצי הפתרון",
      defaultFileName: (number: number) => `קובץ ${number}`,
      placeholder: "הדביקו את הקוד שלכם כאן",
      addFile: "קובץ חדש",
      upload: "העלאה",
      uploadLabel: "העלאת קבצים",
      uploading: "קוראים קבצים...",
      removeFile: (number: number) => `הסרת קובץ ${number}`,
      uploadError: (count: number) =>
        `לא ניתן לקרוא את הקובץ. יש לבחור קובץ טקסט תקין ב־UTF-8, המכיל עד ${count} תווים.`,
      emptyUpload: "לא ניתן להעלות קובץ ריק.",
      limits: (files: number, characters: number) =>
        `עד ${files} קבצים ועד ${characters} תווי קוד בסך הכול.`,
      tooManyFiles: (count: number) => `אפשר לצרף עד ${count} קבצים.`,
      invalidFiles: "יש למלא שמות קבצים תקינים וקוד טקסט תקין.",
      emptyFiles: "כל הקבצים חייבים להכיל תוכן.",
      submit: "שליחת פתרון",
      submitting: "שולחים פתרון...",
      cancel: "ביטול",
      close: "סגירה",
      capsule: (number: number) => `גרסת קוד ${number} נשלחה ללקוח`,
      viewTitle: (number: number) => `גרסת קוד ${number}`,
      viewDescription:
        "הגרסה השמורה לא משתנה. אפשר להשתמש בה כבסיס לגרסה חדשה.",
      viewCompletedDescription:
        "הגרסה השמורה לא משתנה. המשימה הושלמה ולא ניתן לשלוח גרסאות נוספות.",
      revise: "יצירת פתרון חדש מהגרסה הנוכחית",
      tooLong: (count: number) =>
        `הקוד ארוך מדי. אפשר לשלוח עד ${count} תווים בסך הכול.`,
      error: "לא ניתן לשלוח את הגרסה. נסו שוב.",
    },
  },
  userStory: {
    api: {
      invalidRequest: "בקשת השמירה אינה תקינה",
      notFound: "הלקוח אינו זמין",
      sessionClosed: "המשימה נסגרה ולא ניתן לערוך אותה.",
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
