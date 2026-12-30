/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    'index.html',
    'src/**/*.html'
  ],
  theme: {
    extend: {
      colors: {
        primary: {50:'#fdf2f8',100:'#fce7f3',200:'#fbcfe8',300:'#f9a8d4',400:'#e879b9',500:'#d65fa8',600:'#c2418f',700:'#a13273',800:'#83285e',900:'#6b234d'},
        secondary: {50:'#eff6ff',100:'#dbeafe',200:'#bfdbfe',300:'#93c5fd',400:'#60a5fa',500:'#3b82f6',600:'#2563eb',700:'#1d4ed8'},
        accent: {400:'#fbbf24',500:'#f59e0b',600:'#d97706'},
        space: {800:'#141a2e',900:'#0b1020',950:'#070a16'},
        // ShippingBox colors
        ember: {50:'#fdf6ef',100:'#f9e8d8',200:'#f2cfb0',300:'#e9b184',400:'#e08d55',500:'#d9702f',600:'#c55a22',700:'#a2441d',800:'#83381e',900:'#6b301c'},
        sand: {100:'#f5efe6',200:'#e8dcc8',300:'#d9c7a8',400:'#c8a882',500:'#b3906a',600:'#96744f'},
        ink: {800:'#241d17',900:'#191410',950:'#120e0b'},
        dusty: {500: '#6b5a44'},
        // OrgaClientes colors
        brand: {50:  '#fdf2f8',100: '#fce7f3',200: '#fbcfe8',300: '#f9a8d4',400: '#f472b6',500: '#ec4899',600: '#db2777',700: '#be185d',800: '#9d174d',900: '#831843'},
        azure: {400: '#60a5fa',500: '#3b82f6',600: '#2563eb',700: '#1d4ed8'},
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Trebuchet MS"', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        'glow-pink': '0 0 24px rgba(214, 95, 168, 0.45)',
        'card': '0 10px 30px -10px rgba(11, 16, 32, 0.6)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 4s ease-in-out infinite',
        'pop': 'pop 0.35s ease-out',
        'flash': 'flash 0.5s ease-out',
        'fade': 'fade .25s ease',
        'spin': 'spin .8s linear infinite',
        'shake': 'shake .5s'
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        pop: {
          '0%': { transform: 'scale(0.6)', opacity: '0.4' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        flash: {
          '0%': { boxShadow: '0 0 0 0 rgba(214, 95, 168, 0.8)' },
          '100%': { boxShadow: '0 0 0 14px rgba(214, 95, 168, 0)' },
        },
        fade: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        spin: { to: { transform: 'rotate(360deg)' } },
        shake: {
          '0%':  { transform: 'translate(0px, 1px)' },
          '10%': { transform: 'translate(0px, 2px)' },
          '20%': { transform: 'translate(0px, 3px)' },
          '30%': { transform: 'translate(0px, 2px)' },
          '40%': { transform: 'translate(0px, 1px)' },
          '50%': { transform: 'translate(0px, 2px)' },
          '60%': { transform: 'translate(0px, 3px)' },
          '70%': { transform: 'translate(0px, 2px)' },
          '80%': { transform: 'translate(0px, 1px)' },
          '90%': { transform: 'translate(0px, 2px)' },
          '100%': { transform: 'translate(0px, 3px)' }
        } 
      }
    }
  },
  plugins: [],
}

