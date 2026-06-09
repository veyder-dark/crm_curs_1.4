import { Link } from 'react-router-dom';
import './Landing.css';

export default function Landing() {
  return (
    <div className="landing">
      {/* Navigation */}
      <nav className="landing-nav">
        <div className="nav-container">
          <div className="nav-brand" onClick={() => window.scrollTo(0, 0)}>
            <div className="brand-icon">
              <i className="fas fa-bolt"></i>
            </div>
            <span className="brand-text">UpCRM<span className="brand-tech">.tech</span></span>
          </div>
          <div className="nav-links">
            <a href="#features">Возможности</a>
            <a href="#pricing">Тарифы</a>
            <a href="#contacts">Контакты</a>
          </div>
          <div className="nav-actions">
            <Link to="/login" className="btn btn-ghost">Войти</Link>
            <Link to="/register" className="btn btn-primary">Регистрация</Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-container">
          <div className="hero-badge">
            <i className="fas fa-rocket"></i>
            <span>Новая версия 2.0 уже доступна</span>
          </div>
          <h1 className="hero-title">
            CRM для тех, кто<br />
            <span className="gradient-text">ценит время</span>
          </h1>
          <p className="hero-subtitle">
            Автоматизируйте продажи, управляйте задачами и увеличивайте прибыль с умной CRM-системой нового поколения
          </p>
          <div className="hero-buttons">
            <Link to="/register" className="btn btn-primary btn-large">
              <span>Начать бесплатно</span>
              <i className="fas fa-arrow-right"></i>
            </Link>
            <Link to="/login" className="btn btn-outline btn-large">
              <i className="fas fa-play-circle"></i>
              <span>Войти в демо</span>
            </Link>
          </div>
          
          {/* Dashboard Preview */}
          <div className="dashboard-preview">
            <div className="preview-fade"></div>
            <div className="preview-window">
              <div className="window-header">
                <div className="window-dot red"></div>
                <div className="window-dot yellow"></div>
                <div className="window-dot green"></div>
                <span className="window-title">app.upcrm.tech</span>
              </div>
              <div className="window-content">
                <div className="preview-stats">
                  <div className="stat-card">
                    <div className="stat-label">Выручка</div>
                    <div className="stat-value green">₽2.4M</div>
                    <div className="stat-change green">+18%</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Клиенты</div>
                    <div className="stat-value blue">847</div>
                    <div className="stat-change green">+23</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Задачи</div>
                    <div className="stat-value purple">156</div>
                    <div className="stat-change">32 сегодня</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Конверсия</div>
                    <div className="stat-value orange">34%</div>
                    <div className="stat-change green">+5%</div>
                  </div>
                </div>
                <div className="preview-grid">
                  <div className="preview-chart">
                    <canvas id="hero-chart"></canvas>
                  </div>
                  <div className="preview-deals">
                    <div className="deals-title">Последние сделки</div>
                    <div className="deals-list">
                      <div className="deal-item">
                        <span>ТехноПлюс</span>
                        <span className="deal-value green">₽59,880</span>
                      </div>
                      <div className="deal-item">
                        <span>СтройИнвест</span>
                        <span className="deal-value blue">₽179,880</span>
                      </div>
                      <div className="deal-item">
                        <span>ЭлектроСервис</span>
                        <span className="deal-value gray">₽11,880</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="features-section">
        <div className="features-container">
          <div className="section-header">
            <h2>Всё для роста бизнеса</h2>
            <p>Инструменты, которые действительно работают</p>
          </div>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <i className="fas fa-chart-line"></i>
              </div>
              <h3>Дашборд</h3>
              <p>Аналитика и KPI в реальном времени. Графики, воронки продаж, прогнозы.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <i className="fas fa-tasks"></i>
              </div>
              <h3>Задачи</h3>
              <p>Канбан-доска, напоминания, автоматизация рутины.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <i className="fas fa-users"></i>
              </div>
              <h3>Клиенты</h3>
              <p>База контактов, история общения, LTV, сегментация.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <i className="fas fa-boxes"></i>
              </div>
              <h3>Склад</h3>
              <p>Учёт товаров, приход/расход, остатки, автоматические уведомления.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <i className="fas fa-file-invoice-dollar"></i>
              </div>
              <h3>Отчёты</h3>
              <p>Финансовые и управленческие отчёты, экспорт в Excel.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <i className="fas fa-plug"></i>
              </div>
              <h3>Интеграции</h3>
              <p>Телефония, мессенджеры, email - всё в одном месте.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="pricing-section">
        <div className="pricing-container">
          <div className="section-header">
            <h2>Простые тарифы</h2>
            <p>Без скрытых платежей. Отменить можно в любой момент.</p>
          </div>
          <div className="pricing-grid">
            <div className="pricing-card">
              <div className="pricing-name">Старт</div>
              <div className="pricing-price">
                <span className="price">0</span>
                <span className="period"> навсегда</span>
              </div>
              <p className="pricing-desc">Идеально для знакомства</p>
              <ul className="pricing-features">
                <li><i className="fas fa-check"></i><span>До 100 контактов</span></li>
                <li><i className="fas fa-check"></i><span>3 сотрудника</span></li>
                <li><i className="fas fa-check"></i><span>1 ГБ хранилища</span></li>
                <li><i className="fas fa-check"></i><span>Базовая аналитика</span></li>
                <li><i className="fas fa-check"></i><span>Email поддержка</span></li>
              </ul>
              <Link to="/register" className="btn btn-primary btn-full">Начать бесплатно</Link>
            </div>
            <div className="pricing-card popular">
              <div className="popular-badge">ПОПУЛЯРНЫЙ</div>
              <div className="pricing-name">Бизнес</div>
              <div className="pricing-price">
                <span className="price">4 990</span>
                <span className="period">/мес</span>
              </div>
              <p className="pricing-desc">Для растущих команд</p>
              <ul className="pricing-features">
                <li><i className="fas fa-check"></i><span>Безлимитные контакты</span></li>
                <li><i className="fas fa-check"></i><span>До 20 сотрудников</span></li>
                <li><i className="fas fa-check"></i><span>50 ГБ хранилища</span></li>
                <li><i className="fas fa-check"></i><span>Продвинутая аналитика</span></li>
                <li><i className="fas fa-check"></i><span>Телефония</span></li>
                <li><i className="fas fa-check"></i><span>Интеграции</span></li>
                <li><i className="fas fa-check"></i><span>Приоритетная поддержка</span></li>
              </ul>
              <Link to="/register" className="btn btn-white btn-full">Выбрать тариф</Link>
            </div>
            <div className="pricing-card">
              <div className="pricing-name">Корпоративный</div>
              <div className="pricing-price">
                <span className="price">14 990</span>
                <span className="period">/мес</span>
              </div>
              <p className="pricing-desc">Для крупного бизнеса</p>
              <ul className="pricing-features">
                <li><i className="fas fa-check"></i><span>Всё из Бизнес</span></li>
                <li><i className="fas fa-check"></i><span>Безлимитные сотрудники</span></li>
                <li><i className="fas fa-check"></i><span>1 ТБ хранилища</span></li>
                <li><i className="fas fa-check"></i><span>Кастомные интеграции</span></li>
                <li><i className="fas fa-check"></i><span>Выделенный менеджер</span></li>
                <li><i className="fas fa-check"></i><span>SLA 99.9%</span></li>
                <li><i className="fas fa-check"></i><span>Обучение персонала</span></li>
              </ul>
              <Link to="/register" className="btn btn-primary btn-full">Выбрать тариф</Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="cta-container">
          <h2>Готовы начать?</h2>
          <p>Присоединяйтесь к 10,000+ компаний, которые уже используют UpCRM</p>
          <Link to="/register" className="btn btn-white btn-large">Попробовать бесплатно</Link>
        </div>
      </section>

      {/* Footer */}
      <footer id="contacts" className="landing-footer">
        <div className="footer-container">
          <div className="footer-grid">
            <div className="footer-brand">
              <div className="footer-logo">
                <div className="brand-icon">
                  <i className="fas fa-bolt"></i>
                </div>
                <span>UpCRM.tech</span>
              </div>
              <p>CRM система нового поколения для вашего бизнеса</p>
            </div>
            <div className="footer-col">
              <h4>Продукт</h4>
              <ul>
                <li><a href="#features">Возможности</a></li>
                <li><a href="#pricing">Тарифы</a></li>
                <li><a href="#">Интеграции</a></li>
                <li><a href="#">Обновления</a></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Компания</h4>
              <ul>
                <li><a href="#">О нас</a></li>
                <li><a href="#">Блог</a></li>
                <li><a href="#">Карьера</a></li>
                <li><a href="#">Контакты</a></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Поддержка</h4>
              <ul>
                <li><a href="#">Документация</a></li>
                <li><a href="#">FAQ</a></li>
                <li><a href="#">Статус системы</a></li>
                <li><a href="#">Связаться</a></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <div>© 2024 UpCRM.tech. Все права защищены.</div>
            <div className="footer-social">
              <a href="#"><i className="fab fa-telegram"></i></a>
              <a href="#"><i className="fab fa-vk"></i></a>
              <a href="#"><i className="fab fa-youtube"></i></a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}