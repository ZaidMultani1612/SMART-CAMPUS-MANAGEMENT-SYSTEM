import React from 'react';

const StatCard = ({ title, value, subtitle, icon: Icon, color = 'blue' }) => {
  return (
    <div className="stat-card">
      <div className="stat-card-info">
        <span className="stat-card-title">{title}</span>
        <span className="stat-card-value">{value}</span>
        {subtitle && <span className="stat-card-sub">{subtitle}</span>}
      </div>
      {Icon && (
        <div className={`stat-card-icon icon-${color}`}>
          <Icon size={26} />
        </div>
      )}
    </div>
  );
};

export default StatCard;
