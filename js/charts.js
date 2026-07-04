/* ===== Chart.js rendering ===== */

const CHART_COLORS = {
  accent: '#ffd400',
  accentSoft: 'rgba(255, 212, 0, 0.18)',
  dim: '#9a9aa6',
  grid: 'rgba(255, 255, 255, 0.07)',
  after: '#37e08d',
  afterSoft: 'rgba(55, 224, 141, 0.15)'
};

Chart.defaults.color = CHART_COLORS.dim;
Chart.defaults.font.family = "'Rajdhani', sans-serif";
Chart.defaults.font.size = 13;
Chart.defaults.font.weight = 600;

const charts = {};

function destroyChart(key) {
  if (charts[key]) { charts[key].destroy(); delete charts[key]; }
}

function renderOverallRing(overall) {
  destroyChart('ring');
  charts.ring = new Chart(document.getElementById('overallRingChart'), {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [overall, 100 - overall],
        backgroundColor: [CHART_COLORS.accent, 'rgba(255,255,255,0.06)'],
        borderWidth: 0,
        borderRadius: 8
      }]
    },
    options: {
      cutout: '78%',
      responsive: false,
      animation: { animateRotate: true, duration: 1100 },
      plugins: { legend: { display: false }, tooltip: { enabled: false } }
    }
  });
}

function renderRadar(scores) {
  destroyChart('radar');
  charts.radar = new Chart(document.getElementById('radarChart'), {
    type: 'radar',
    data: {
      labels: ['Power', 'Speed', 'Range', 'Handling', 'Overall'],
      datasets: [{
        label: 'Build Score',
        data: [scores.power, scores.speed, scores.range, scores.handling, scores.overall],
        backgroundColor: CHART_COLORS.accentSoft,
        borderColor: CHART_COLORS.accent,
        borderWidth: 2,
        pointBackgroundColor: CHART_COLORS.accent,
        pointRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          min: 0, max: 100,
          ticks: { display: false, stepSize: 25 },
          grid: { color: CHART_COLORS.grid },
          angleLines: { color: CHART_COLORS.grid },
          pointLabels: { font: { size: 13, weight: 700 } }
        }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function renderBeforeAfter(compare) {
  destroyChart('beforeAfter');
  // Normalize each metric to % of its "after" value so bars are comparable.
  const metrics = [
    ['Top Speed', compare.topSpeed],
    ['Acceleration', compare.accel],
    ['Range', compare.range],
    ['Peak Power', compare.peakPower],
    ['Overall', compare.overall]
  ];
  charts.beforeAfter = new Chart(document.getElementById('beforeAfterChart'), {
    type: 'bar',
    data: {
      labels: metrics.map(([name]) => name),
      datasets: [
        {
          label: 'Before',
          data: metrics.map(([, m]) => m.before),
          backgroundColor: 'rgba(255, 212, 0, 0.35)',
          borderColor: CHART_COLORS.accent,
          borderWidth: 1,
          borderRadius: 6
        },
        {
          label: 'After',
          data: metrics.map(([, m]) => m.after),
          backgroundColor: CHART_COLORS.afterSoft,
          borderColor: CHART_COLORS.after,
          borderWidth: 1.5,
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { grid: { display: false } },
        y: { grid: { color: CHART_COLORS.grid }, beginAtZero: true }
      },
      plugins: {
        legend: { labels: { boxWidth: 14, boxHeight: 14 } },
        tooltip: {
          callbacks: {
            label: ctx => {
              const m = metrics[ctx.dataIndex][1];
              return `${ctx.dataset.label}: ${ctx.parsed.y} ${m.unit}`;
            }
          }
        }
      }
    }
  });
}

function renderStyleRadar(styleScores) {
  destroyChart('styleRadar');
  charts.styleRadar = new Chart(document.getElementById('styleRadarChart'), {
    type: 'radar',
    data: {
      labels: ['Appearance', 'Customization', 'Color Scheme', 'Cleanliness', 'Uniqueness'],
      datasets: [{
        data: [
          styleScores.appearance, styleScores.customization, styleScores.colorScheme,
          styleScores.cleanliness, styleScores.uniqueness
        ],
        backgroundColor: CHART_COLORS.accentSoft,
        borderColor: CHART_COLORS.accent,
        borderWidth: 2,
        pointBackgroundColor: CHART_COLORS.accent,
        pointRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          min: 0, max: 100,
          ticks: { display: false, stepSize: 25 },
          grid: { color: CHART_COLORS.grid },
          angleLines: { color: CHART_COLORS.grid },
          pointLabels: { font: { size: 12, weight: 700 } }
        }
      },
      plugins: { legend: { display: false } }
    }
  });
}
