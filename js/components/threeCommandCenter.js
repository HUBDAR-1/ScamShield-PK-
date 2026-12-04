/**
 * ScamShield PK - 3D 5-Agent Cybersecurity Monitoring Command Center
 * Team ShieldForge
 */
import { icon } from '../icons.js';

export const SPECIALIST_AGENTS = [
  { id: 'msg', name: 'Message Intelligence Agent', role: 'SMS & NLP Parsing', angle: 0 },
  { id: 'url', name: 'URL Intelligence Agent', role: 'Domain & TLD Risk', angle: 1.25 },
  { id: 'context', name: 'Context Verification Agent', role: 'Pakistani Entities (BISP/Banks)', angle: 2.51 },
  { id: 'threat', name: 'Threat Assessment Agent', role: 'Risk Scoring & Heuristics', angle: 3.77 },
  { id: 'safety', name: 'Safety Advisor Agent', role: 'FIA & PTA Remediation', angle: 5.03 }
];

let threeRenderer = null;
let threeScene = null;
let threeCamera = null;
let threeAnimId = null;
let agentMeshes = [];
let centralHubMesh = null;
let networkLines = null;

export function renderThreeCommandCenter(agentStates = {}) {
  return `
    <div class="command-center-box card card-glow" style="margin-bottom: 24px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 32px; height: 32px; border-radius: 8px; background: rgba(16, 185, 129, 0.2); color: var(--accent-emerald); display: flex; align-items: center; justify-content: center;">
            ${icon('activity', 'icon', 18)}
          </div>
          <div>
            <h3 style="font-size: 1.05rem;">3D Cybersecurity Investigation Command Center</h3>
            <p style="font-size: 0.75rem; color: var(--text-muted);">
              Real-time synchronization across 5 specialist intelligence agents
            </p>
          </div>
        </div>
        <div class="agent-live-badge">
          <span class="live-dot"></span> LIVE FORENSIC MESH
        </div>
      </div>

      <!-- 3D Canvas Viewport -->
      <div id="three-viewport-container" class="three-viewport">
        <canvas id="three-command-canvas"></canvas>
      </div>

      <!-- Real Agent Status Grid -->
      <div class="agents-status-grid">
        ${SPECIALIST_AGENTS.map(agent => {
          const status = agentStates[agent.id] || 'Waiting';
          let statusClass = 'status-waiting';
          if (status === 'Processing') statusClass = 'status-processing';
          if (status === 'Completed') statusClass = 'status-completed';
          if (status === 'Failed') statusClass = 'status-failed';

          return `
            <div class="agent-card ${statusClass}">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                <span style="font-size: 0.75rem; font-weight: 700; color: var(--text-primary);">${agent.name}</span>
                <span class="agent-status-pill">${status}</span>
              </div>
              <span style="font-size: 0.65rem; color: var(--text-muted);">${agent.role}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

export function initThreeVisualization() {
  const container = document.getElementById('three-viewport-container');
  const canvas = document.getElementById('three-command-canvas');
  if (!container || !canvas || typeof THREE === 'undefined') return;

  // Cleanup old instance if existing
  if (threeAnimId) cancelAnimationFrame(threeAnimId);

  const width = container.clientWidth || 800;
  const height = 240;

  threeScene = new THREE.Scene();
  threeCamera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
  threeCamera.position.set(0, 0, 16);

  threeRenderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  threeRenderer.setSize(width, height);
  threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Central Threat Hub Node
  const hubGeo = new THREE.IcosahedronGeometry(2, 2);
  const hubMat = new THREE.MeshBasicMaterial({ color: 0x10b981, wireframe: true });
  centralHubMesh = new THREE.Mesh(hubGeo, hubMat);
  threeScene.add(centralHubMesh);

  // Specialist Agent Orbiting Nodes
  agentMeshes = [];
  const radius = 7.5;

  SPECIALIST_AGENTS.forEach((agent, i) => {
    const nodeGeo = new THREE.SphereGeometry(0.7, 16, 16);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
    const mesh = new THREE.Mesh(nodeGeo, nodeMat);
    
    mesh.position.x = radius * Math.cos(agent.angle);
    mesh.position.y = radius * Math.sin(agent.angle) * 0.45;
    mesh.position.z = radius * Math.sin(agent.angle) * 0.7;

    mesh.userData = { id: agent.id, angle: agent.angle };
    agentMeshes.push(mesh);
    threeScene.add(mesh);

    // Connecting beam to hub
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      mesh.position
    ]);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.6 });
    const line = new THREE.Line(lineGeo, lineMat);
    threeScene.add(line);
  });

  // Animation Loop
  function animate() {
    threeAnimId = requestAnimationFrame(animate);

    if (centralHubMesh) {
      centralHubMesh.rotation.x += 0.005;
      centralHubMesh.rotation.y += 0.008;
    }

    agentMeshes.forEach(mesh => {
      mesh.rotation.y += 0.02;
    });

    threeRenderer.render(threeScene, threeCamera);
  }

  animate();
}

export function updateThreeAgentStatus(agentId, status) {
  if (!agentMeshes || agentMeshes.length === 0) return;
  const target = agentMeshes.find(m => m.userData?.id === agentId);
  if (target) {
    let color = 0x64748b; // waiting
    if (status === 'Processing') color = 0xf59e0b; // amber
    if (status === 'Completed') color = 0x10b981; // emerald
    if (status === 'Failed') color = 0xef4444; // red
    target.material.color.setHex(color);
  }
}
