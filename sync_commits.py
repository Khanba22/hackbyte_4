import os
import shutil
import json
import subprocess

# --- CONFIGURATION ---
SOURCE_REPO_URL = "https://github.com/Khanba22/no-code-node.git" # Repo Y: Place your source remote URL here
DEST_REPO_URL = "https://github.com/Khanba22/hackbyte_4.git"     # Repo X: Place your destination remote URL here
N = 5 # Pull every Nth commit

STATE_FILE = "sync_state.json"
SOURCE_DIR = "./repo_source"
DEST_DIR = "./repo_dest"
# ---------------------

def run_cmd(cmd, cwd=None):
    """Utility function to execute shell commands reliably."""
    result = subprocess.run(cmd, cwd=cwd, shell=True, capture_output=True, text=True, encoding='utf-8', errors='replace')
    if result.returncode != 0:
        print(f"Command failed: {cmd}")
        print(f"Error output: {result.stderr}")
        raise Exception(f"Command failed with error code {result.returncode}")
    return result.stdout.strip()

def setup_repo(url, directory):
    """Clone the repository if it doesn't exist, else fetch the latest."""
    if not os.path.exists(directory):
        print(f"Cloning {url} into {directory}...")
        run_cmd(f'git clone "{url}" "{directory}"')
    else:
        print(f"Fetching updates for {directory}...")
        run_cmd("git fetch --all", cwd=directory)

def get_filtered_commits(n):
    """Retrieve chronologically ordered commit hashes and filter every Nth commit."""
    # Getting commit hashes from history of current default branch
    output = run_cmd('git log --pretty=format:"%H"', cwd=SOURCE_DIR)
    lines = [line.strip() for line in output.split('\n') if line.strip()]
    lines.reverse() # Sort oldest to newest
    
    if not lines:
        return []
        
    filtered = []
    for i, commit_hash in enumerate(lines):
        if i % n == 0:
            filtered.append(commit_hash)
            
    # Always include the very last commit, whether it lands on an Nth multiple or not
    if lines[-1] not in filtered:
        filtered.append(lines[-1])
        
    return filtered

def init_state(n):
    """Initialize the JSON state file with filtered commits processing info."""
    print("Initializing state...")
    setup_repo(SOURCE_REPO_URL, SOURCE_DIR)
    commits = get_filtered_commits(n)
    
    state = {
        "commitsLeft": len(commits),
        "commitsDone": 0,
        "currentIndex": 0,
        "commits": commits # Stored implicitly to know what to checkout based on currentIndex
    }
    
    save_state(state)
    return state

def load_state():
    """Load the state variables from JSON."""
    if not os.path.exists(STATE_FILE):
        return None
    with open(STATE_FILE, "r") as f:
        return json.load(f)

def save_state(state):
    """Persist the state to the JSON file."""
    with open(STATE_FILE, "w") as f:
        json.dump(state, f, indent=4)

def copy_state():
    """Synchronize source files to dest exactly matching the source file structure, keeping .git intact."""
    # First delete all content inside DEST_DIR (excluding .git/)
    for item in os.listdir(DEST_DIR):
        if item == ".git":
            continue
        path = os.path.join(DEST_DIR, item)
        if os.path.isdir(path):
            shutil.rmtree(path)
        else:
            os.remove(path)
            
    # Then copy content over from SOURCE_DIR (again, excluding .git/)
    for item in os.listdir(SOURCE_DIR):
        if item == ".git":
            continue
        src_path = os.path.join(SOURCE_DIR, item)
        dst_path = os.path.join(DEST_DIR, item)
        if os.path.isdir(src_path):
            shutil.copytree(src_path, dst_path)
        else:
            shutil.copy2(src_path, dst_path)

def commit():
    """Main procedure invoked each time the script is run. Processes the index-matched commit."""
    state = load_state()
    if state is None:
        state = init_state(N)
        
    if state["commitsLeft"] <= 0:
        print("All targeted commits have been processed.")
        return
        
    current_index = state["currentIndex"]
    commits = state["commits"]
    
    if current_index >= len(commits):
        print("Index out of bounds! All done.")
        return
        
    target_hash = commits[current_index]
    print(f"--- Processing commit {current_index + 1}/{len(commits)}: {target_hash} ---")
    
    # 1. Update/Checkout the precise commit state in Source repository (Repo Y)
    setup_repo(SOURCE_REPO_URL, SOURCE_DIR)
    print(f"Checking out {target_hash} in source...")
    run_cmd(f"git checkout {target_hash}", cwd=SOURCE_DIR)
    
    # Fetch the commit message corresponding to the source commit
    commit_msg = run_cmd(f'git log -1 --pretty=format:"%B" {target_hash}', cwd=SOURCE_DIR)
    
    # 2. Prepare Destination repository (Repo X)
    setup_repo(DEST_REPO_URL, DEST_DIR)
    
    # 3. Synchronize file states
    print("Moving codebase state to destination...")
    copy_state()
    
    # 4. Commit and push
    run_cmd("git add -A", cwd=DEST_DIR)
    status = run_cmd("git status --porcelain", cwd=DEST_DIR)
    
    if status.strip():
        # If files indeed changed, build the commit
        print("Changes detected. Generating commit in destination repository...")
        
        msg_file = os.path.abspath("temp_commit_msg.txt")
        with open(msg_file, "w", encoding="utf-8") as f:
            f.write(f"Sync state at original commit: {target_hash}\n\n{commit_msg}")
            
        run_cmd(f'git commit -F "{msg_file}"', cwd=DEST_DIR)
        os.remove(msg_file)
        
        print("Pushing iteration to destination remote...")
        run_cmd("git push origin HEAD", cwd=DEST_DIR)
    else:
        print("No file changes required for this step. Skipped commit insertion.")
        
    # 5. Move json pointers and flush
    state["commitsDone"] += 1
    state["commitsLeft"] -= 1
    state["currentIndex"] += 1
    save_state(state)
    
    print(f"Finished. JSON State updated. Commits left: {state['commitsLeft']}")

if __name__ == "__main__":
    commit()
