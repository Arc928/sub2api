export default {
  batchImageGuide: {
    title: 'Batch Image Generation',
    description: 'Submit multiple prompts in one job and download the generated images when complete'
  },
  // Home Page
  home: {
    viewOnGithub: 'View on GitHub',
    viewDocs: 'View Documentation',
    docs: 'Docs',
    switchToLight: 'Switch to Light Mode',
    switchToDark: 'Switch to Dark Mode',
    dashboard: 'Dashboard',
    login: 'Login',
    getStarted: 'Get Started',
    goToDashboard: 'Go to Dashboard',
    // User-focused value proposition
    heroSubtitle: 'One Key, All AI Models',
    heroTitleLine1: 'One API key',
    heroTitleLine2: 'for every',
    heroTitleLine3: 'coding agent',
    heroDescription: 'Connect coding tools like Claude Code, Codex and OpenCode to {site}. Route requests through one gateway and pay for what you use.',
    guide: {
      nav: 'Page navigation', status: 'Status', affiliate: 'Partners', models: 'Models', browse: 'Browse models',
      start: 'View setup', supported: 'Compatible harnesses',
      quickstart: {
        label: 'Connect', title: 'Change the URL.', accent: 'Keep your workflow.',
        intro: 'Set the gateway URL and key in your preferred tool. Keep your project code and workflow intact.',
        one: 'Messages, Responses, Gemini and Chat Completions',
        two: 'One gateway, with model access determined by the key’s group',
        three: 'Keep tool calls and streaming responses',
        client: 'Client'
      },
      routing: {
        label: 'Routing', title: 'Switch channels.', accent: 'Keep your settings.',
        intro: 'Send requests to a single gateway. The path identifies the protocol and the key’s group determines the available channels.',
        one: 'Use one address across protocols',
        two: 'Switch compatible groups in the dashboard without rotating keys',
        three: 'Limit, expire or disable each key independently',
        diagram: 'Clients access model channels through one gateway', gateway: 'Gateway',
        request: 'Sending', routing: 'Routing', response: 'Responding', returning: 'Returning', done: 'Complete',
        caption: '{client} uses the {protocol} API to reach {model}.'
      },
      usage: {
        label: 'Usage', title: 'Trace the cost', accent: 'of every request.',
        intro: 'Review the model, group, time to first token and actual cost of each request.',
        one: 'Track input, output, cache writes and cache reads separately',
        two: 'Expand any request to inspect tokens and cost',
        three: 'Filter by key, model or date range',
        sample: 'Sample data', recent: 'Last 5 requests', latency: 'First token',
        live: 'Live', paused: 'Paused', pause: 'Pause updates', resume: 'Resume updates',
        input: 'Input', output: 'Output', read: 'Cache read', write: 'Cache write', details: 'Check key usage'
      },
      capabilities: {
        label: 'Capabilities', title: 'Built for teams that ship with agents',
        availability: 'Availability', availabilityText: 'Spread requests across available upstream accounts when one gets busy.',
        pricing: 'Usage pricing', pricingText: 'Review the cost of each call based on the model and actual usage.',
        protocol: 'Native protocols', protocolText: 'Use Messages, Responses, Gemini and Chat Completions through a single gateway.',
        billing: 'Account balance', billingText: 'Check available funds and spending history to plan project budgets.',
        payments: 'Online top-ups', paymentsText: 'Choose an available payment method and track your payment in order history.',
        logs: 'Request logs', logsText: 'See the model, token counts, latency and cost for every call.',
        control: 'Key management', controlText: 'Give each project its own key, group, spending cap and expiration date.'
      },
      steps: {
        label: 'Get started', title: 'Get started in three steps',
        account: 'Create an account', accountText: 'Register and sign in to open the dashboard.',
        login: 'Sign in', loginText: 'Open the dashboard with your existing account.',
        key: 'Create a key', keyText: 'Choose a group and create an API key for your project.',
        fund: 'Top up and create a key', fundText: 'Add funds, choose a group and set a limit for your key.',
        connect: 'Connect your agent', connectText: 'Set the base URL and key, then send your first request.'
      },
      finish: {
        label: 'Start now', title: 'One gateway for', accent: 'every coding agent',
        intro: 'Create your first API key on {site}.',
        greet: 'Say hello to the mascot', welcome: 'Hi, welcome to {site}!',
        found: 'Hey, you found me!', tip: 'Start with an API key!'
      }
    },
    endpointCard: {
      label: 'API Endpoint',
      copy: 'Copy',
      copied: 'Copied',
      speedTest: 'Test network latency',
      testing: 'Testing…',
      error: 'Failed',
      timeout: 'Timed out',
      fallbackName: 'Default',
      fallbackDesc: 'OpenAI and Anthropic compatible'
    },
    tags: {
      subscriptionToApi: 'Subscription to API',
      stickySession: 'Session Persistence',
      realtimeBilling: 'Pay As You Go'
    },
    // Pain points section
    painPoints: {
      title: 'Sound Familiar?',
      items: {
        expensive: {
          title: 'High Subscription Costs',
          desc: 'Paying for multiple AI subscriptions that add up every month'
        },
        complex: {
          title: 'Account Chaos',
          desc: 'Managing scattered accounts and API keys across different platforms'
        },
        unstable: {
          title: 'Service Interruptions',
          desc: 'Single accounts hitting rate limits and disrupting your workflow'
        },
        noControl: {
          title: 'No Usage Control',
          desc: "Can't track where your money goes or limit team member usage"
        }
      }
    },
    // Solutions section
    solutions: {
      title: 'We Solve These Problems',
      subtitle: 'Three simple steps to stress-free AI access'
    },
    features: {
      unifiedGateway: 'One-Click Access',
      unifiedGatewayDesc: 'Get a single API key to call all connected AI models. No separate applications needed.',
      multiAccount: 'Always Reliable',
      multiAccountDesc: 'Smart routing across multiple upstream accounts with automatic failover. Say goodbye to errors.',
      balanceQuota: 'Pay What You Use',
      balanceQuotaDesc: 'Usage-based billing with quota limits. Full visibility into team consumption.'
    },
    // Comparison section
    comparison: {
      title: 'Why Choose Us?',
      headers: {
        feature: 'Comparison',
        official: 'Official Subscriptions',
        us: 'Our Platform'
      },
      items: {
        pricing: {
          feature: 'Pricing',
          official: 'Fixed monthly fee, pay even if unused',
          us: 'Pay only for what you use'
        },
        models: {
          feature: 'Model Selection',
          official: 'Single provider only',
          us: 'Switch between models freely'
        },
        management: {
          feature: 'Account Management',
          official: 'Manage each service separately',
          us: 'Unified key, one dashboard'
        },
        stability: {
          feature: 'Stability',
          official: 'Single account rate limits',
          us: 'Multi-account pool, auto-failover'
        },
        control: {
          feature: 'Usage Control',
          official: 'Not available',
          us: 'Quotas & detailed analytics'
        }
      }
    },
    providers: {
      title: 'Supported AI Models',
      description: 'One API, Multiple Choices',
      supported: 'Supported',
      soon: 'Soon',
      claude: 'Claude',
      gemini: 'Gemini',
      antigravity: 'Antigravity',
      more: 'More'
    },
    // CTA section
    cta: {
      title: 'Ready to Get Started?',
      description: 'Sign up now and get free trial credits to experience seamless AI access',
      button: 'Sign Up Free'
    },
    footer: {
      allRightsReserved: 'All rights reserved.'
    }
  },

  // Key Usage Query Page
  keyUsage: {
    title: 'API Key Usage',
    subtitle: 'Enter your API Key to view real-time spending and usage status',
    placeholder: 'sk-ant-mirror-xxxxxxxxxxxx',
    query: 'Query',
    querying: 'Querying...',
    privacyNote: 'Your Key is processed locally in the browser and will not be stored',
    dateRange: 'Date Range:',
    dateRangeToday: 'Today',
    dateRange7d: '7 Days',
    dateRange30d: '30 Days',
    dateRange90d: '90 Days',
    dateRangeCustom: 'Custom',
    apply: 'Apply',
    used: 'Used',
    detailInfo: 'Detail Information',
    tokenStats: 'Token Statistics',
    dailyDetail: 'Daily Detail',
    modelStats: 'Model Usage Statistics',
    // Table headers
    date: 'Date',
    model: 'Model',
    requests: 'Requests',
    inputTokens: 'Input Tokens',
    outputTokens: 'Output Tokens',
    cacheCreationTokens: 'Cache Creation',
    cacheReadTokens: 'Cache Read',
    cacheWriteTokens: 'Cache Write',
    totalTokens: 'Total Tokens',
    cost: 'Cost',
    // Status
    quotaMode: 'Key Quota Mode',
    walletBalance: 'Wallet Balance',
    // Ring card titles
    totalQuota: 'Total Quota',
    limit5h: '5-Hour Limit',
    limitDaily: 'Daily Limit',
    limit7d: '7-Day Limit',
    limitWeekly: 'Weekly Limit',
    limitMonthly: 'Monthly Limit',
    // Detail rows
    remainingQuota: 'Remaining Quota',
    expiresAt: 'Expires At',
    todayExpires: '(expires today)',
    daysLeft: '({days} days)',
    usedQuota: 'Used Quota',
    resetNow: 'Resetting soon',
    subscriptionType: 'Subscription Type',
    billingType: 'Billing Type',
    subscriptionExpires: 'Subscription Expires',
    // Usage stat cells
    todayRequests: 'Today Requests',
    todayInputTokens: 'Today Input',
    todayOutputTokens: 'Today Output',
    todayTokens: 'Today Tokens',
    todayCacheCreation: 'Today Cache Creation',
    todayCacheRead: 'Today Cache Read',
    todayCost: 'Today Cost',
    rpmTpm: 'RPM / TPM',
    totalRequests: 'Total Requests',
    totalInputTokens: 'Total Input',
    totalOutputTokens: 'Total Output',
    totalTokensLabel: 'Total Tokens',
    totalCacheCreation: 'Total Cache Creation',
    totalCacheRead: 'Total Cache Read',
    totalCost: 'Total Cost',
    avgDuration: 'Avg Duration',
    // Messages
    enterApiKey: 'Please enter an API Key',
    querySuccess: 'Query successful',
    queryFailed: 'Query failed',
    queryFailedRetry: 'Query failed, please try again later',
    noDailyUsage: 'No daily usage data',
  },

  // Setup Wizard
  setup: {
    title: 'Sub2API Setup',
    description: 'Configure your Sub2API instance',
    database: {
      title: 'Database Configuration',
      description: 'Connect to your PostgreSQL database',
      host: 'Host',
      port: 'Port',
      username: 'Username',
      password: 'Password',
      databaseName: 'Database Name',
      sslMode: 'SSL Mode',
      passwordPlaceholder: 'Password',
      ssl: {
        disable: 'Disable',
        require: 'Require',
        verifyCa: 'Verify CA',
        verifyFull: 'Verify Full'
      }
    },
    redis: {
      title: 'Redis Configuration',
      description: 'Connect to your Redis server',
      host: 'Host',
      port: 'Port',
      username: 'Username (optional)',
      password: 'Password (optional)',
      database: 'Database',
      usernamePlaceholder: 'Leave empty for default user',
      passwordPlaceholder: 'Password',
      enableTls: 'Enable TLS',
      enableTlsHint: 'Use TLS when connecting to Redis (public CA certs)'
    },
    admin: {
      title: 'Admin Account',
      description: 'Create your administrator account',
      email: 'Email',
      password: 'Password',
      confirmPassword: 'Confirm Password',
      passwordPlaceholder: 'Min 8 characters',
      confirmPasswordPlaceholder: 'Confirm password',
      passwordMismatch: 'Passwords do not match'
    },
    ready: {
      title: 'Ready to Install',
      description: 'Review your configuration and complete setup',
      database: 'Database',
      redis: 'Redis',
      adminEmail: 'Admin Email'
    },
    status: {
      testing: 'Testing...',
      success: 'Connection Successful',
      testConnection: 'Test Connection',
      installing: 'Installing...',
      completeInstallation: 'Complete Installation',
      completed: 'Installation completed!',
      redirecting: 'Redirecting to login page...',
      restarting: 'Service is restarting, please wait...',
      timeout: 'Service restart is taking longer than expected. Please refresh the page manually.'
    }
  },

  // Common
}
