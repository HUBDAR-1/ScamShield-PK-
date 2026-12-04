import os
import re

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

files_order = [
    'js/icons.js',
    'js/services/authService.js',
    'js/store.js',
    'js/services/historyStorageService.js',
    'js/services/workspaceService.js',
    'js/services/creationStudioService.js',
    'js/services/toolRegistryService.js',
    'js/services/missionOrchestratorService.js',
    'js/services/markdownService.js',
    'js/services/aiProviderService.js',
    'js/services/voiceRecorderService.js',
    'js/services/securityInvestigationService.js',
    'js/services/workflowService.js',
    'js/services/securityWorkspaceService.js',
    'js/services/visualEffectsService.js',
    'js/components/header.js',
    'js/components/floatingControls.js',
    'js/components/homeView.js',
    'js/components/securityLabView.js',
    'js/components/missionModeView.js',
    'js/components/creationStudioView.js',
    'js/components/workflowView.js',
    'js/components/securityWorkspaceView.js',
    'js/components/mahaChatView.js',
    'js/components/settingsModal.js',
    'js/app.js'
]

combined = ['(function() {', '"use strict";', '']

for f in files_order:
    filepath = os.path.join(BASE_DIR, f)
    with open(filepath, 'r', encoding='utf-8') as fp:
        code = fp.read()
    
    # Strip multiline imports
    code = re.sub(r'import\s+[\s\S]*?from\s+[\'"][^\'"]+[\'"];?', '', code)
    # Strip direct imports
    code = re.sub(r'import\s+[\'"][^\'"]+[\'"];?', '', code)
    # Strip export default
    code = re.sub(r'export\s+default\s+[^;]+;?', '', code)
    # Strip export { ... }
    code = re.sub(r'export\s*\{[^}]*\};?', '', code)
    # Strip export keyword before declarations
    code = re.sub(r'export\s+(const|let|var|function|class|async\s+function)\s+', r'\1 ', code)
    
    combined.append(f'/* ==================== MODULE: {f} ==================== */')
    combined.append(code)
    combined.append('')

combined.append('})();')
combined.append('')

bundle_content = '\n'.join(combined)
bundle_path = os.path.join(BASE_DIR, 'js', 'app.bundle.js')
with open(bundle_path, 'w', encoding='utf-8') as fp:
    fp.write(bundle_content)

print(f"Successfully generated {bundle_path} ({len(bundle_content)} bytes)")
