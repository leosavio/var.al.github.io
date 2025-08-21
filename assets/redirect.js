// Professional Redirect Page JavaScript

class RedirectManager {
  constructor(config) {
    this.config = {
      redirectDelay: 3000,
      fallbackDelay: 5000,
      targetUrl: '',
      brandName: '',
      ...config
    };
    
    this.timeLeft = Math.ceil(this.config.redirectDelay / 1000);
    this.redirected = false;
    
    this.init();
  }
  
  init() {
    this.setupElements();
    this.startCountdown();
    this.setupFallbacks();
    this.preloadTarget();
    this.trackVisit();
    this.setupAccessibility();
  }
  
  setupElements() {
    this.timerElement = document.getElementById('timer');
    this.countdownElement = document.getElementById('countdown');
    this.fallbackElement = document.getElementById('fallback');
    this.containerElement = document.querySelector('.container');
  }
  
  startCountdown() {
    this.updateTimer();
    
    this.countdownInterval = setInterval(() => {
      this.timeLeft--;
      this.updateTimer();
      
      if (this.timeLeft <= 0) {
        this.performRedirect();
      }
    }, 1000);
  }
  
  updateTimer() {
    if (this.timerElement) {
      this.timerElement.textContent = this.timeLeft;
    }
    
    // Update progress bar
    const progressFill = document.querySelector('.progress-fill');
    if (progressFill) {
      const progress = ((Math.ceil(this.config.redirectDelay / 1000) - this.timeLeft) / Math.ceil(this.config.redirectDelay / 1000)) * 100;
      progressFill.style.transform = `scaleX(${progress / 100})`;
    }
  }
  
  performRedirect() {
    if (this.redirected) return;
    
    clearInterval(this.countdownInterval);
    this.redirected = true;
    
    if (this.countdownElement) {
      this.countdownElement.innerHTML = '<span class="status-indicator"></span>Redirecionando agora...';
    }
    
    // Add exit animation
    if (this.containerElement) {
      this.containerElement.style.transform = 'translateY(-20px)';
      this.containerElement.style.opacity = '0.8';
    }
    
    // Perform redirect with slight delay for UX
    setTimeout(() => {
      this.redirect();
    }, 500);
  }
  
  redirect() {
    try {
      // Track redirect attempt
      this.trackEvent('redirect_attempt', { url: this.config.targetUrl });
      
      // Use replace to avoid back button issues
      window.location.replace(this.config.targetUrl);
    } catch (error) {
      console.error('Redirect failed:', error);
      this.showError();
    }
  }
  
  setupFallbacks() {
    // Fallback redirect in case JavaScript fails or is disabled
    setTimeout(() => {
      if (!this.redirected && window.location.href.includes('.github.io')) {
        this.redirect();
      }
    }, this.config.fallbackDelay);
    
    // Handle visibility change (tab switching)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !this.redirected) {
        // Resume countdown if page becomes visible again
        this.startCountdown();
      }
    });
    
    // Handle page focus
    window.addEventListener('focus', () => {
      if (!this.redirected && this.timeLeft <= 0) {
        this.performRedirect();
      }
    });
  }
  
  preloadTarget() {
    // Preload the target page for faster loading
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = this.config.targetUrl;
    document.head.appendChild(link);
    
    // Also try to preload DNS
    const dnsLink = document.createElement('link');
    dnsLink.rel = 'dns-prefetch';
    dnsLink.href = new URL(this.config.targetUrl).origin;
    document.head.appendChild(dnsLink);
  }
  
  trackVisit() {
    // Simple analytics tracking
    try {
      if (typeof gtag !== 'undefined') {
        gtag('event', 'page_view', {
          page_title: `${this.config.brandName} Redirect`,
          page_location: window.location.href,
          custom_parameter_1: this.config.targetUrl
        });
      }
    } catch (error) {
      console.warn('Analytics tracking failed:', error);
    }
  }
  
  trackEvent(eventName, parameters = {}) {
    try {
      if (typeof gtag !== 'undefined') {
        gtag('event', eventName, {
          event_category: 'Redirect Page',
          event_label: this.config.brandName,
          ...parameters
        });
      }
    } catch (error) {
      console.warn('Event tracking failed:', error);
    }
  }
  
  setupAccessibility() {
    // Announce to screen readers
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.style.position = 'absolute';
    announcement.style.left = '-10000px';
    announcement.style.width = '1px';
    announcement.style.height = '1px';
    announcement.style.overflow = 'hidden';
    
    document.body.appendChild(announcement);
    
    // Update announcement periodically
    const updateAnnouncement = () => {
      if (this.timeLeft > 0) {
        announcement.textContent = `Redirecionando em ${this.timeLeft} segundos para página de manutenção`;
      } else {
        announcement.textContent = 'Redirecionando agora para página de manutenção';
      }
    };
    
    updateAnnouncement();
    setInterval(updateAnnouncement, 1000);
    
    // Handle keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.target === this.fallbackElement) {
          e.preventDefault();
          this.performRedirect();
        }
      }
      
      // Allow escape to cancel redirect (accessibility feature)
      if (e.key === 'Escape' && !this.redirected) {
        clearInterval(this.countdownInterval);
        this.showCancelOption();
      }
    });
  }
  
  showCancelOption() {
    if (this.countdownElement) {
      this.countdownElement.innerHTML = `
        <div>Redirecionamento pausado. 
        <button onclick="location.reload()" style="background: none; border: 1px solid white; color: white; padding: 5px 10px; border-radius: 4px; margin-left: 10px;">
          Continuar
        </button></div>
      `;
    }
  }
  
  showError() {
    if (this.countdownElement) {
      this.countdownElement.innerHTML = `
        <div style="color: #ff6b6b;">
          <span class="status-indicator" style="background: #ff6b6b;"></span>
          Erro no redirecionamento. Tente o link manual abaixo.
        </div>
      `;
    }
    
    if (this.fallbackElement) {
      this.fallbackElement.style.background = 'rgba(255, 107, 107, 0.3)';
      this.fallbackElement.style.borderColor = 'rgba(255, 107, 107, 0.5)';
    }
  }
}

// Connection status monitoring
class ConnectionMonitor {
  constructor() {
    this.online = navigator.onLine;
    this.setupListeners();
  }
  
  setupListeners() {
    window.addEventListener('online', () => {
      this.online = true;
      this.updateStatus();
    });
    
    window.addEventListener('offline', () => {
      this.online = false;
      this.updateStatus();
    });
  }
  
  updateStatus() {
    const statusElements = document.querySelectorAll('.connection-status');
    statusElements.forEach(element => {
      element.textContent = this.online ? 'Conectado' : 'Sem conexão';
      element.style.color = this.online ? '#4ade80' : '#ff6b6b';
    });
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  // Add smooth loading animation
  document.body.style.opacity = '1';
  
  // Initialize connection monitor
  new ConnectionMonitor();
});

// Export for use in HTML pages
window.RedirectManager = RedirectManager;
