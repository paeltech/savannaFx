# SavannaFX Mobile App - Internal Testing Release Notes

## Version 1.1.0
**Release Date:** December 2026  
**Build Type:** Internal Testing  
**Target Platform:** Android

---

## What's New

This release refreshes the design and wording of SavannaFX to match the website, and makes startup and navigation faster.

---

## Key Features

### Account
- Sign up and log in with email and password
- Password reset
- Edit your profile and request account deletion

### Courses
- Browse courses by level and ask our team about joining
- Short lessons on knowledge, discipline, patience and adaptability
- Tips and quotes

### Analysis
- Dated market analysis for specific trading pairs
- Technical and fundamental perspectives, with key levels and charts where provided

### Signals
- Entry, stop-loss and take-profit levels, with the reasoning behind each trade idea
- Filters by direction, status and market
- History of updates made after publication
- Daily, weekly and monthly passes through Google Play

### Risk tools
- Risk calculator for estimated position size and amount at risk
- Economic calendar from Forex Factory
- Sentiment voting by members

### Mentorship
- Group mentorship and one-on-one mentorship
- Enquiries sent from the app

### Events
- Upcoming and past events
- Event details and registration

### Notifications
- Push notifications and an in-app list with an unread badge
- Email and push preferences

### Help
- FAQ and in-app enquiries
- About SavannaFX, Terms and conditions, and Privacy policy

---

## Design & User Experience

- Dark theme with copper accents and the SavannaFX contour pattern
- Floating bottom navigation for Home, Signals, Analysis, Courses and Profile
- Back buttons on every screen except Home
- Short transitions that respect the reduced motion setting

---

## 🔧 Technical Details

### Platform Support
- **Android:** Minimum SDK 24 (Android 7.0+)
- **iOS:** Supported by the same codebase
- **Tablet Support:** Optimized for tablets

### Permissions Required
- Internet access (for data synchronization)
- Network state (for connectivity checks)
- Boot completed (for background notifications)
- Vibrate (for notification alerts)

### Dependencies
- React Native 0.88
- Expo SDK 58
- Supabase for backend services
- React Query for data management

---

## 🐛 Known Issues & Limitations

### Current Limitations
1. **Payment Integration**
   - Google Play payments need a development or store build and do not work in Expo Go
   - Signal passes are one-time purchases and do not renew automatically

2. **WhatsApp Notifications**
   - Phone verification system in development
   - WhatsApp integration requires phone number verification

3. **Telegram Integration**
   - Telegram notifications coming soon
   - Currently disabled in preferences

### Known Issues
- Some screens may show loading states during initial data fetch
- Notification preferences may require app restart to fully apply
- Large signal lists may take a moment to load on slower connections

---

## 🧪 Testing Focus Areas

Please pay special attention to the following areas during testing:

### Critical Paths
1. **Authentication Flow**
   - [ ] User registration
   - [ ] Login/logout
   - [ ] Password reset
   - [ ] Session persistence

2. **Signal Delivery**
   - [ ] Signal display accuracy
   - [ ] Live updates
   - [ ] Pass purchase and restore
   - [ ] Signal details view
   - [ ] Signal history

3. **Notifications**
   - [ ] Push notification delivery
   - [ ] Notification preferences
   - [ ] Unread badge counts
   - [ ] Notification settings persistence

4. **Navigation**
   - [ ] Screen transitions
   - [ ] Bottom navigation
   - [ ] Back button behavior
   - [ ] Deep linking

### Feature Testing
- [ ] Profile editing and updates
- [ ] Analysis list and details
- [ ] Event registration
- [ ] Course and mentorship enquiries
- [ ] Risk calculator
- [ ] Calendar event display
- [ ] Sentiment voting
- [ ] Help and FAQ sections

### Performance Testing
- [ ] App startup time
- [ ] Screen load times
- [ ] Data refresh performance
- [ ] Memory usage
- [ ] Battery consumption

### Device Testing
- [ ] Various Android versions (7.0+)
- [ ] Different screen sizes
- [ ] Tablet layouts
- [ ] Landscape orientation (where applicable)

---

## 📝 Feedback & Reporting

### How to Report Issues
Please report any bugs, crashes, or issues you encounter:

1. **Bug Reports Should Include:**
   - Device model and Android version
   - Steps to reproduce
   - Screenshots or screen recordings
   - Expected vs. actual behavior
   - App version (1.1.0)

2. **Feedback Channels:**
   - Email: info@savannafx.co
   - Include "Internal Testing" in subject line

### What We're Looking For
- **Bugs:** Any crashes, errors, or unexpected behavior
- **UX Issues:** Confusing navigation, unclear labels, usability problems
- **Performance:** Slow loading, laggy animations, battery drain
- **Feature Requests:** Missing functionality or improvements
- **Design Feedback:** Visual issues, layout problems, accessibility concerns

---

## 🚀 Next Steps

### Upcoming Features (Future Releases)
- Enhanced WhatsApp notification system
- Telegram integration
- Offline mode support
- Advanced charting tools
- Trade journal functionality
- Social trading features

---

## 📱 Installation Instructions

### For Internal Testers

1. **Download the APK**
   - You will receive a download link via email
   - Or download from Google Play Console (Internal Testing track)

2. **Install the App**
   - Enable "Install from Unknown Sources" if installing APK directly
   - Follow on-screen installation prompts

3. **First Launch**
   - Create an account or log in with existing credentials
   - Grant necessary permissions when prompted
   - Complete profile setup

4. **Getting Started**
   - Explore the home dashboard
   - Explore courses, analysis and signals
   - Review notification preferences
   - Try the risk calculator and other tools

---

## ⚠️ Important Notes

### Data & Privacy
- This is a testing version - use test accounts only
- Real trading data may be limited in testing environment
- All data is subject to our Privacy Policy

### Support
- Support is available during testing phase
- Response time may be slower than production
- Critical issues will be prioritized

### Updates
- Updates will be pushed via Google Play Console
- You'll be notified when new test builds are available
- No automatic updates - manual installation required

---

## 🙏 Thank You!

Thank you for participating in the internal testing of SavannaFX Mobile! Your feedback is invaluable in helping us create the best possible trading experience.

**Happy Testing! 📱📈**

---

**Version:** 1.1.0  
**Build Date:** December 2026  
**Testing Period:** Internal Testing Phase  
**Contact:** info@savannafx.co
