import { useState, useRef, useEffect, useCallback } from "react";

// ===== DATA: File System Simulation =====
const createInitialFS = () => ({
  "C:": {
    type: "dir",
    children: {
      Users: {
        type: "dir",
        children: {
          Admin: {
            type: "dir",
            children: {
              Desktop: {
                type: "dir",
                children: {
                  "report_2024.xlsx": { type: "file", size: 24000 },
                  "memo.txt": { type: "file", size: 512, content: "会議メモ: プロジェクトA進捗報告" },
                  "photo.jpg": { type: "file", size: 3500000 },
                  "old_backup.zip": { type: "file", size: 15000000 },
                  "secret_notes.txt": { type: "file", size: 1024, content: "極秘情報: パスワードリスト" },
                  Projects: {
                    type: "dir",
                    children: {
                      "app.py": { type: "file", size: 4096 },
                      "config.ini": { type: "file", size: 256 },
                      logs: {
                        type: "dir",
                        children: {
                          "error_20240101.log": { type: "file", size: 8192, content: "ERROR: Connection timeout at 192.168.1.50\nWARN: Disk usage 85%\nERROR: Auth failed for user admin\nINFO: Service restarted" },
                          "error_20240102.log": { type: "file", size: 6144, content: "ERROR: Database connection lost\nERROR: Timeout at 10.0.0.1\nWARN: Memory usage critical\nINFO: Backup completed" },
                          "access_20240101.log": { type: "file", size: 4096, content: "192.168.1.100 GET /index.html 200\n10.0.0.5 POST /api/login 401\n172.16.0.1 GET /dashboard 200\n192.168.1.50 GET /api/data 500" },
                          "access_20240102.log": { type: "file", size: 5120, content: "192.168.1.100 GET /index.html 200\n10.0.0.5 POST /api/login 200\n192.168.1.50 GET /api/data 200\n172.16.0.1 DELETE /api/users 403" },
                        },
                      },
                    },
                  },
                },
              },
              Documents: {
                type: "dir",
                children: {
                  "readme.txt": { type: "file", size: 2048, content: "プロジェクト概要ドキュメント" },
                  "budget.csv": { type: "file", size: 1024, content: "項目,金額\n人件費,5000000\n設備費,2000000\n雑費,500000" },
                  Archives: { type: "dir", children: {} },
                },
              },
              Downloads: {
                type: "dir",
                children: {
                  "setup.exe": { type: "file", size: 50000000 },
                  "data.csv": { type: "file", size: 10240 },
                },
              },
            },
          },
        },
      },
      Windows: {
        type: "dir",
        children: {
          System32: {
            type: "dir",
            children: {
              "cmd.exe": { type: "file", size: 289792 },
              "notepad.exe": { type: "file", size: 201216 },
              drivers: { type: "dir", children: { "etc": { type: "dir", children: { "hosts": { type: "file", size: 824, content: "# localhost\n127.0.0.1 localhost\n::1 localhost\n192.168.1.1 gateway.local" } } } } },
            },
          },
        },
      },
      temp: {
        type: "dir",
        children: {
          "cache_001.tmp": { type: "file", size: 4096 },
          "cache_002.tmp": { type: "file", size: 8192 },
        },
      },
    },
  },
});

// ===== DATA: Scenarios =====
const scenarios = [
  {
    id: 1,
    difficulty: "初級",
    diffColor: "#00ff41",
    title: "デスクトップのファイル探索",
    description: "デスクトップにある「secret_notes.txt」の内容を確認せよ。",
    hint: "typeコマンドでファイルの中身を表示できます。cdで移動、dirで一覧表示。",
    acceptableCommands: [
      { pattern: /type\s+.*secret_notes\.txt/i, step: "final" },
      { pattern: /cd\s+.*Desktop/i, step: "nav" },
      { pattern: /dir/i, step: "list" },
    ],
    successMessage: "ファイルの中身を確認できました！typeコマンドはテキストファイルの内容表示に使います。",
    explanation: "【解説】typeコマンドはUNIXのcatに相当します。実務では設定ファイルやログの素早い確認に頻繁に使用します。パイプ(|)と組み合わせて type file.txt | find \"keyword\" のように検索にも使えます。",
  },
  {
    id: 2,
    difficulty: "初級",
    diffColor: "#00ff41",
    title: "不要ファイルの削除",
    description: "デスクトップにある「old_backup.zip」を削除せよ。",
    hint: "delコマンドでファイルを削除できます。まずcdでDesktopに移動しましょう。",
    acceptableCommands: [
      { pattern: /del\s+.*old_backup\.zip/i, step: "final" },
      { pattern: /erase\s+.*old_backup\.zip/i, step: "final" },
    ],
    successMessage: "ファイルを削除しました！",
    explanation: "【解説】delとeraseは同じ機能です。/Pオプションで確認付き削除、/Fで読み取り専用ファイルも強制削除できます。実務では del /S で再帰削除、del *.tmp で一括削除が便利です。⚠️ ゴミ箱を経由しないため、復元できません。",
  },
  {
    id: 3,
    difficulty: "中級",
    diffColor: "#ffdd00",
    title: "ログファイルからエラー抽出",
    description: "Projects/logsフォルダ内の全ログファイルからERRORを含む行を抽出せよ。",
    hint: "findまたはfindstrコマンドでテキスト検索できます。ワイルドカード(*.log)も活用しましょう。",
    acceptableCommands: [
      { pattern: /find(str)?\s+.*"?ERROR"?\s+.*\*\.log/i, step: "final" },
      { pattern: /find(str)?\s+\/[sS]\s+.*"?ERROR"?/i, step: "final" },
      { pattern: /type\s+\*\.log\s*\|\s*find(str)?\s+.*ERROR/i, step: "final" },
    ],
    successMessage: "エラーログの抽出に成功しました！",
    explanation: "【解説】findは単純な文字列検索、findstrは正規表現対応の高機能版です。実務ではサーバー障害時のログ解析に必須のスキルです。findstr /R で正規表現、/I で大文字小文字無視、/N で行番号付き表示が可能です。",
  },
  {
    id: 4,
    difficulty: "中級",
    diffColor: "#ffdd00",
    title: "ファイル一括操作",
    description: "tempフォルダ内の全.tmpファイルを削除し、フォルダが空であることを確認せよ。",
    hint: "del *.tmp でワイルドカード削除。dirで確認できます。",
    acceptableCommands: [
      { pattern: /del\s+.*\*\.tmp/i, step: "partial" },
      { pattern: /del\s+.*temp\\\*\.\*/i, step: "partial" },
      { pattern: /dir/i, step: "final" },
    ],
    successMessage: "一時ファイルを全て削除し、確認完了！",
    explanation: "【解説】ワイルドカード(*)を使った一括操作は強力です。実務ではディスク容量確保のために del /S /Q C:\\temp\\*.tmp のような定期クリーンアップをバッチファイルに組み込みます。タスクスケジューラと組み合わせれば自動化も可能です。",
  },
  {
    id: 5,
    difficulty: "上級",
    diffColor: "#ff4444",
    title: "ネットワーク接続の調査",
    description: "現在のIPアドレスを確認し、ゲートウェイ(192.168.1.1)への接続をテストせよ。",
    hint: "ipconfigでIP確認、pingで接続テスト。",
    acceptableCommands: [
      { pattern: /ipconfig/i, step: "partial" },
      { pattern: /ping\s+192\.168\.1\.1/i, step: "final" },
    ],
    successMessage: "ネットワーク接続の確認完了！",
    explanation: "【解説】ipconfigはネットワーク設定の確認に必須です。/allで詳細表示、/releaseと/renewでIPの再取得ができます。ping は接続確認の基本で、-t で連続ping、-n で回数指定。tracert でルート追跡もできます。実務ではネットワーク障害の初期切り分けに使います。",
  },
  {
    id: 6,
    difficulty: "上級",
    diffColor: "#ff4444",
    title: "ディレクトリ構造の再構築",
    description: "DocumentsフォルダにBackup\\2024というサブフォルダを作成し、Desktopのreport_2024.xlsxをそこにコピーせよ。",
    hint: "mkdir で階層フォルダ作成、copy でファイルコピー。",
    acceptableCommands: [
      { pattern: /mkdir\s+.*Backup\\2024/i, step: "partial" },
      { pattern: /md\s+.*Backup\\2024/i, step: "partial" },
      { pattern: /copy\s+.*report_2024\.xlsx/i, step: "final" },
      { pattern: /xcopy\s+.*report_2024\.xlsx/i, step: "final" },
    ],
    successMessage: "フォルダ構造の再構築とファイルコピー完了！",
    explanation: "【解説】mkdirは途中のフォルダも自動作成します。copyは単体コピー、xcopyは高機能版(/Sで再帰、/Eで空フォルダ含む)、robocopyは最も堅牢で実務推奨です。robocopy /MIR でフォルダのミラーリング同期もできます。",
  },
  {
    id: 7,
    difficulty: "上級",
    diffColor: "#ff4444",
    title: "パイプとリダイレクト",
    description: "access_20240101.logからステータスコード500のアクセスを抽出し、結果をerrors.txtに保存せよ。",
    hint: "findstr + リダイレクト(>)を組み合わせます。",
    acceptableCommands: [
      { pattern: /find(str)?\s+.*"?500"?\s+.*access.*>\s*\w+/i, step: "final" },
      { pattern: /type\s+.*access.*\|\s*find(str)?.*500.*>\s*\w+/i, step: "final" },
    ],
    successMessage: "リダイレクトでファイル出力成功！",
    explanation: "【解説】パイプ(|)はコマンドの出力を次のコマンドの入力に渡します。リダイレクト(>)は出力をファイルに書き込み、>>は追記です。この組み合わせは実務でログ分析・レポート生成に多用します。for /f と組み合わせればさらに高度な処理が可能です。",
  },
];

// ===== DATA: Reverse Search =====
const reverseSearchDB = [
  { query: "ファイルを探す", cmd: "dir /S /B ファイル名", desc: "指定したファイルをサブフォルダ含めて検索。/Sは再帰検索、/Bはパスのみ表示。", options: "/S 再帰検索 | /B 簡易表示 | /A 属性指定 | /O ソート" },
  { query: "ファイルを削除", cmd: "del ファイル名", desc: "ファイルを削除。フォルダは削除できない（rmdirを使用）。", options: "/P 確認付き | /F 強制 | /S 再帰 | /Q 確認なし" },
  { query: "フォルダを作る", cmd: "mkdir フォルダ名", desc: "新しいフォルダを作成。中間フォルダも自動生成される。", options: "中間パスも自動作成（例: mkdir A\\B\\C）" },
  { query: "フォルダを削除", cmd: "rmdir /S /Q フォルダ名", desc: "フォルダとその中身を丸ごと削除。", options: "/S 中身ごと削除 | /Q 確認なし" },
  { query: "ファイルをコピー", cmd: "copy 元 先", desc: "ファイルを別の場所にコピー。", options: "/Y 上書き確認なし | /V 検証付き | xcopy /S で再帰コピー" },
  { query: "ファイルを移動", cmd: "move 元 先", desc: "ファイルまたはフォルダを移動。リネームにも使える。", options: "/Y 上書き確認なし" },
  { query: "ファイルの名前を変更", cmd: "ren 旧名 新名", desc: "ファイル名を変更。ワイルドカードで一括変更も可能。", options: "ren *.txt *.bak のような一括変更" },
  { query: "テキストを検索", cmd: 'findstr "文字列" ファイル名', desc: "ファイル内のテキストを検索。正規表現にも対応。", options: "/S 再帰 | /I 大小無視 | /R 正規表現 | /N 行番号" },
  { query: "ファイルの中身を見る", cmd: "type ファイル名", desc: "テキストファイルの内容を表示。", options: "type file | more でページ表示" },
  { query: "IPアドレスを確認", cmd: "ipconfig", desc: "ネットワーク設定を表示。", options: "/all 詳細 | /release IP解放 | /renew IP再取得 | /flushdns DNSキャッシュ削除" },
  { query: "接続テスト", cmd: "ping ホスト名", desc: "指定ホストへの接続を確認。", options: "-t 連続 | -n 回数 | -l サイズ | -4 IPv4強制" },
  { query: "ネットワーク経路", cmd: "tracert ホスト名", desc: "パケットの経路を追跡。", options: "-d DNS解決しない | -h 最大ホップ数" },
  { query: "ポートの使用状況", cmd: "netstat -an", desc: "開いているポートと接続を一覧表示。", options: "-a 全接続 | -n 数値表示 | -o PID表示 | -b プロセス名" },
  { query: "プロセスを確認", cmd: "tasklist", desc: "実行中のプロセスを一覧表示。", options: "/FI フィルタ | /V 詳細 | /SVC サービス表示" },
  { query: "プロセスを終了", cmd: "taskkill /PID プロセスID /F", desc: "プロセスを強制終了。", options: "/IM イメージ名 | /PID プロセスID | /F 強制 | /T ツリー" },
  { query: "環境変数を確認", cmd: "set", desc: "環境変数を一覧表示。set PATHで特定変数を確認。", options: "set 変数名=値 で設定 | setx で永続設定" },
  { query: "ディスク容量を確認", cmd: "wmic logicaldisk get size,freespace,caption", desc: "ドライブの容量と空き容量を表示。", options: "dir でフォルダサイズも確認可能" },
  { query: "ファイルの属性を変更", cmd: "attrib +R ファイル名", desc: "ファイル属性（読み取り専用等）を変更。", options: "+R/-R 読取専用 | +H/-H 隠し | +S/-S システム | /S 再帰" },
  { query: "日付と時刻", cmd: "date /t & time /t", desc: "現在の日付と時刻を表示。", options: "/t 表示のみ（変更しない）" },
  { query: "画面をクリア", cmd: "cls", desc: "画面をクリアする。", options: "オプションなし" },
  { query: "コマンド履歴", cmd: "doskey /history", desc: "入力したコマンドの履歴を表示。", options: "F7キーでも履歴表示可能" },
  { query: "バッチ処理", cmd: "for %i in (*.txt) do @echo %i", desc: "ファイルに対してループ処理。バッチファイル内では%%iを使用。", options: "/R 再帰 | /F ファイル内容 | /L 数値ループ" },
  { query: "ヘルプを見る", cmd: "コマンド名 /?", desc: "コマンドの詳しい使い方を表示。", options: "help でコマンド一覧表示" },
  { query: "DNS確認", cmd: "nslookup ドメイン名", desc: "ドメインのDNS情報を確認。", options: "対話モードで詳細クエリ可能" },
  { query: "システム情報", cmd: "systeminfo", desc: "OSバージョン、メモリ等のシステム情報を表示。", options: "パイプでfindと組み合わせて絞り込み" },
];

// ===== Helper Functions =====
const resolvePath = (fs, pathStr) => {
  const clean = pathStr.replace(/\//g, "\\").replace(/^\\+/, "");
  const parts = clean.split("\\").filter(Boolean);
  let node = fs;
  for (const p of parts) {
    if (!node || node.type !== "dir" && !node.children) {
      if (node && node[p]) { node = node[p]; continue; }
      return null;
    }
    const children = node.children || node;
    if (children[p]) {
      node = children[p];
    } else {
      return null;
    }
  }
  return node;
};

const getAbsolutePath = (cwd, rel) => {
  if (/^[A-Z]:\\/i.test(rel)) return rel;
  if (rel === "..") {
    const parts = cwd.split("\\").filter(Boolean);
    if (parts.length <= 1) return parts[0] || "C:";
    parts.pop();
    return parts.join("\\");
  }
  if (rel.startsWith("..\\")) {
    const parts = cwd.split("\\").filter(Boolean);
    const relParts = rel.split("\\").filter(Boolean);
    while (relParts[0] === "..") {
      relParts.shift();
      if (parts.length > 1) parts.pop();
    }
    return [...parts, ...relParts].join("\\");
  }
  return cwd + "\\" + rel;
};

const navigateFS = (fs, pathStr) => {
  const parts = pathStr.split("\\").filter(Boolean);
  let node = fs;
  for (const p of parts) {
    const children = node.children || node;
    if (children && children[p]) {
      node = children[p];
    } else {
      return null;
    }
  }
  return node;
};

const getNodeChildren = (fs, pathStr) => {
  const node = navigateFS(fs, pathStr);
  if (!node) return null;
  return node.children || (node.type === "dir" ? {} : null);
};

const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
};

// ===== Main App =====
export default function CmdMaster() {
  const [activeTab, setActiveTab] = useState("terminal");
  const [fs, setFs] = useState(createInitialFS);
  const [cwd, setCwd] = useState("C:\\Users\\Admin\\Desktop");
  const [history, setHistory] = useState([
    { type: "system", text: "Microsoft Windows [Version 10.0.22631.4460]" },
    { type: "system", text: "(c) Microsoft Corporation. All rights reserved." },
    { type: "system", text: "" },
    { type: "system", text: "╔══════════════════════════════════════════════════════════════╗" },
    { type: "system", text: "║  CMD MASTER v2.0 — Windows コマンドプロンプト学習ツール     ║" },
    { type: "system", text: "║  タブを切り替えて各モードを使用してください                 ║" },
    { type: "system", text: "║  help と入力するとコマンド一覧を表示します                  ║" },
    { type: "system", text: "╚══════════════════════════════════════════════════════════════╝" },
    { type: "system", text: "" },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [cmdHistory, setCmdHistory] = useState([]);
  const [cmdHistIdx, setCmdHistIdx] = useState(-1);
  const [activeScenario, setActiveScenario] = useState(null);
  const [scenarioProgress, setScenarioProgress] = useState({});
  const [completedScenarios, setCompletedScenarios] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [glitchText, setGlitchText] = useState("");
  const termRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.scrollTop = termRef.current.scrollHeight;
    }
  }, [history]);

  useEffect(() => {
    const chars = "01アイウエオカキクケコ@#$%^&*";
    let i = 0;
    const iv = setInterval(() => {
      if (i < 20) {
        setGlitchText((p) => p + chars[Math.floor(Math.random() * chars.length)]);
        i++;
      } else {
        clearInterval(iv);
        setTimeout(() => setGlitchText(""), 500);
      }
    }, 50);
    return () => clearInterval(iv);
  }, [activeTab]);

  const addOutput = useCallback((lines) => {
    setHistory((p) => [...p, ...lines.map((l) => (typeof l === "string" ? { type: "output", text: l } : l))]);
  }, []);

  const executeCommand = useCallback(
    (raw) => {
      const trimmed = raw.trim();
      if (!trimmed) return;

      setHistory((p) => [...p, { type: "prompt", text: `${cwd}>`, cmd: trimmed }]);
      setCmdHistory((p) => [...p, trimmed]);
      setCmdHistIdx(-1);

      const parts = trimmed.split(/\s+/);
      const cmd = parts[0].toLowerCase();
      const args = parts.slice(1).join(" ");

      // Check scenario
      if (activeScenario) {
        const sc = scenarios.find((s) => s.id === activeScenario);
        if (sc) {
          for (const ac of sc.acceptableCommands) {
            if (ac.pattern.test(trimmed)) {
              if (ac.step === "final") {
                addOutput([
                  { type: "success", text: `✅ ${sc.successMessage}` },
                  { type: "explain", text: "" },
                  { type: "explain", text: sc.explanation },
                ]);
                setCompletedScenarios((p) => new Set([...p, sc.id]));
                setActiveScenario(null);
                setShowHint(false);
                processCommand(cmd, args, trimmed);
                return;
              } else {
                addOutput([{ type: "hint", text: "✓ 正しい方向です。続けてください..." }]);
              }
            }
          }
        }
      }

      processCommand(cmd, args, trimmed);
    },
    [cwd, fs, activeScenario, addOutput]
  );

  const processCommand = (cmd, args, raw) => {
    switch (cmd) {
      case "help": {
        addOutput([
          { type: "help", text: "━━━ 基本コマンド一覧 ━━━" },
          { type: "help", text: "  dir          ディレクトリ内容を表示" },
          { type: "help", text: "  cd [path]    ディレクトリを移動" },
          { type: "help", text: "  type [file]  ファイルの内容を表示" },
          { type: "help", text: "  del [file]   ファイルを削除" },
          { type: "help", text: "  copy [s] [d] ファイルをコピー" },
          { type: "help", text: "  move [s] [d] ファイルを移動" },
          { type: "help", text: "  mkdir [dir]  フォルダを作成" },
          { type: "help", text: "  rmdir [dir]  フォルダを削除" },
          { type: "help", text: "  ren [o] [n]  ファイル名を変更" },
          { type: "help", text: "  find(str)    テキストを検索" },
          { type: "help", text: "  cls          画面をクリア" },
          { type: "help", text: "  ipconfig     ネットワーク設定表示" },
          { type: "help", text: "  ping [host]  接続テスト" },
          { type: "help", text: "  netstat      ネットワーク接続状態" },
          { type: "help", text: "  tasklist     プロセス一覧" },
          { type: "help", text: "  systeminfo   システム情報" },
          { type: "help", text: "  echo [text]  テキストを表示" },
          { type: "help", text: "  tree         ディレクトリツリー表示" },
          { type: "help", text: "" },
        ]);
        break;
      }
      case "cls": {
        setHistory([]);
        break;
      }
      case "dir": {
        const targetPath = args ? getAbsolutePath(cwd, args.replace(/\/[sSbBaA]/g, "").trim() || ".") : cwd;
        const children = getNodeChildren(fs, targetPath);
        if (!children) {
          addOutput([{ type: "error", text: `ディレクトリが見つかりません: ${args || cwd}` }]);
          break;
        }
        const lines = [
          { type: "output", text: ` ${targetPath} のディレクトリ` },
          { type: "output", text: "" },
        ];
        let fileCount = 0, dirCount = 0, totalSize = 0;
        for (const [name, item] of Object.entries(children)) {
          if (item.type === "dir") {
            lines.push({ type: "dir-entry", text: `  <DIR>          ${name}` });
            dirCount++;
          } else {
            const size = (item.size || 0).toString().padStart(14, " ");
            lines.push({ type: "file-entry", text: `  ${size} ${name}` });
            fileCount++;
            totalSize += item.size || 0;
          }
        }
        lines.push({ type: "output", text: `     ${fileCount} 個のファイル    ${totalSize.toLocaleString()} バイト` });
        lines.push({ type: "output", text: `     ${dirCount} 個のディレクトリ` });
        addOutput(lines);
        break;
      }
      case "cd": {
        if (!args || args === ".") break;
        const newPath = getAbsolutePath(cwd, args);
        const node = navigateFS(fs, newPath);
        if (node && (node.type === "dir" || node.children)) {
          setCwd(newPath);
        } else {
          addOutput([{ type: "error", text: `指定されたパスが見つかりません: ${args}` }]);
        }
        break;
      }
      case "type": {
        if (!args) { addOutput([{ type: "error", text: "構文: type ファイル名" }]); break; }
        const filePath = getAbsolutePath(cwd, args);
        const node = navigateFS(fs, filePath);
        if (node && node.type === "file") {
          if (node.content) {
            addOutput(node.content.split("\n").map((l) => ({ type: "output", text: l })));
          } else {
            addOutput([{ type: "output", text: `[バイナリファイル: ${formatSize(node.size)}]` }]);
          }
        } else {
          addOutput([{ type: "error", text: `ファイルが見つかりません: ${args}` }]);
        }
        break;
      }
      case "del":
      case "erase": {
        if (!args) { addOutput([{ type: "error", text: "構文: del ファイル名" }]); break; }
        const cleanArgs = args.replace(/\/[pPfFsSqQ]\s*/g, "").trim();
        if (cleanArgs.includes("*")) {
          const dirPath = cleanArgs.includes("\\") ? getAbsolutePath(cwd, cleanArgs.substring(0, cleanArgs.lastIndexOf("\\"))) : cwd;
          const pattern = cleanArgs.includes("\\") ? cleanArgs.substring(cleanArgs.lastIndexOf("\\") + 1) : cleanArgs;
          const regex = new RegExp("^" + pattern.replace(/\./g, "\\.").replace(/\*/g, ".*") + "$", "i");
          setFs((prev) => {
            const newFs = JSON.parse(JSON.stringify(prev));
            const parent = navigateFS(newFs, dirPath);
            if (parent && parent.children) {
              let deleted = 0;
              for (const name of Object.keys(parent.children)) {
                if (parent.children[name].type === "file" && regex.test(name)) {
                  delete parent.children[name];
                  deleted++;
                }
              }
              addOutput([{ type: "output", text: `${deleted} 個のファイルを削除しました。` }]);
            }
            return newFs;
          });
        } else {
          const filePath = getAbsolutePath(cwd, cleanArgs);
          const pathParts = filePath.split("\\").filter(Boolean);
          const fileName = pathParts.pop();
          const parentPath = pathParts.join("\\");
          setFs((prev) => {
            const newFs = JSON.parse(JSON.stringify(prev));
            const parent = navigateFS(newFs, parentPath);
            if (parent && parent.children && parent.children[fileName] && parent.children[fileName].type === "file") {
              delete parent.children[fileName];
              addOutput([{ type: "output", text: `${fileName} を削除しました。` }]);
            } else {
              addOutput([{ type: "error", text: `ファイルが見つかりません: ${cleanArgs}` }]);
            }
            return newFs;
          });
        }
        break;
      }
      case "mkdir":
      case "md": {
        if (!args) { addOutput([{ type: "error", text: "構文: mkdir フォルダ名" }]); break; }
        const targetDir = getAbsolutePath(cwd, args);
        setFs((prev) => {
          const newFs = JSON.parse(JSON.stringify(prev));
          const parts = targetDir.split("\\").filter(Boolean);
          let current = newFs;
          for (const p of parts) {
            const ch = current.children || current;
            if (!ch[p]) {
              ch[p] = { type: "dir", children: {} };
            }
            current = ch[p];
          }
          addOutput([{ type: "output", text: `ディレクトリ ${targetDir} を作成しました。` }]);
          return newFs;
        });
        break;
      }
      case "rmdir":
      case "rd": {
        if (!args) { addOutput([{ type: "error", text: "構文: rmdir フォルダ名" }]); break; }
        const cleanA = args.replace(/\/[sSqQ]\s*/g, "").trim();
        const dirPath = getAbsolutePath(cwd, cleanA);
        const pp = dirPath.split("\\").filter(Boolean);
        const dirName = pp.pop();
        const parentP = pp.join("\\");
        setFs((prev) => {
          const newFs = JSON.parse(JSON.stringify(prev));
          const parent = navigateFS(newFs, parentP);
          if (parent && parent.children && parent.children[dirName]) {
            delete parent.children[dirName];
            addOutput([{ type: "output", text: `${dirName} を削除しました。` }]);
          } else {
            addOutput([{ type: "error", text: `ディレクトリが見つかりません: ${cleanA}` }]);
          }
          return newFs;
        });
        break;
      }
      case "copy": {
        const cpParts = args.split(/\s+/);
        if (cpParts.length < 2) { addOutput([{ type: "error", text: "構文: copy 元 先" }]); break; }
        const src = getAbsolutePath(cwd, cpParts[0]);
        const dst = getAbsolutePath(cwd, cpParts[1]);
        const srcNode = navigateFS(fs, src);
        if (!srcNode || srcNode.type !== "file") {
          addOutput([{ type: "error", text: `ファイルが見つかりません: ${cpParts[0]}` }]);
          break;
        }
        setFs((prev) => {
          const newFs = JSON.parse(JSON.stringify(prev));
          const dstParts = dst.split("\\").filter(Boolean);
          const dstName = dstParts.pop();
          const dstParentPath = dstParts.join("\\");
          let dstParent = navigateFS(newFs, dstParentPath);
          if (!dstParent) {
            const dstNode2 = navigateFS(newFs, dst);
            if (dstNode2 && dstNode2.type === "dir") {
              const srcParts2 = src.split("\\").filter(Boolean);
              dstNode2.children[srcParts2[srcParts2.length - 1]] = JSON.parse(JSON.stringify(srcNode));
              addOutput([{ type: "output", text: "1 個のファイルをコピーしました。" }]);
              return newFs;
            }
            addOutput([{ type: "error", text: `コピー先が見つかりません: ${cpParts[1]}` }]);
            return prev;
          }
          if (dstParent.children) {
            dstParent.children[dstName] = JSON.parse(JSON.stringify(srcNode));
          }
          addOutput([{ type: "output", text: "1 個のファイルをコピーしました。" }]);
          return newFs;
        });
        break;
      }
      case "move": {
        const mvParts = args.split(/\s+/);
        if (mvParts.length < 2) { addOutput([{ type: "error", text: "構文: move 元 先" }]); break; }
        const mvSrc = getAbsolutePath(cwd, mvParts[0]);
        const mvDst = getAbsolutePath(cwd, mvParts[1]);
        setFs((prev) => {
          const newFs = JSON.parse(JSON.stringify(prev));
          const srcParts = mvSrc.split("\\").filter(Boolean);
          const srcName = srcParts.pop();
          const srcParent = navigateFS(newFs, srcParts.join("\\"));
          if (!srcParent || !srcParent.children || !srcParent.children[srcName]) {
            addOutput([{ type: "error", text: `移動元が見つかりません: ${mvParts[0]}` }]);
            return prev;
          }
          const item = srcParent.children[srcName];
          const dstNode = navigateFS(newFs, mvDst);
          if (dstNode && dstNode.type === "dir") {
            dstNode.children[srcName] = item;
          } else {
            const dstParts = mvDst.split("\\").filter(Boolean);
            const dstName = dstParts.pop();
            const dstParent = navigateFS(newFs, dstParts.join("\\"));
            if (dstParent && dstParent.children) {
              dstParent.children[dstName] = item;
            }
          }
          delete srcParent.children[srcName];
          addOutput([{ type: "output", text: "1 個のファイルを移動しました。" }]);
          return newFs;
        });
        break;
      }
      case "ren":
      case "rename": {
        const rnParts = args.split(/\s+/);
        if (rnParts.length < 2) { addOutput([{ type: "error", text: "構文: ren 旧名 新名" }]); break; }
        setFs((prev) => {
          const newFs = JSON.parse(JSON.stringify(prev));
          const children = getNodeChildren(newFs, cwd);
          if (children && children[rnParts[0]]) {
            children[rnParts[1]] = children[rnParts[0]];
            delete children[rnParts[0]];
            addOutput([{ type: "output", text: `${rnParts[0]} → ${rnParts[1]} にリネームしました。` }]);
          } else {
            addOutput([{ type: "error", text: `ファイルが見つかりません: ${rnParts[0]}` }]);
          }
          return newFs;
        });
        break;
      }
      case "find":
      case "findstr": {
        const fMatch = raw.match(/(?:find(?:str)?)\s+(?:\/[iInNsSrR]\s+)*"?([^"]+)"?\s+(.+)/i);
        if (!fMatch) {
          addOutput([{ type: "error", text: `構文: ${cmd} "検索文字列" ファイル名` }]);
          break;
        }
        const needle = fMatch[1];
        const fileArg = fMatch[2].replace(/>\s*\w+.*$/, "").trim();
        const isRedirect = raw.includes(">");

        if (fileArg.includes("*")) {
          const searchDir = cwd;
          const children = getNodeChildren(fs, searchDir);
          if (children) {
            const ext = fileArg.replace("*", "");
            const results = [];
            for (const [name, item] of Object.entries(children)) {
              if (item.type === "file" && name.endsWith(ext) && item.content) {
                const lines = item.content.split("\n").filter((l) => l.includes(needle));
                lines.forEach((l) => results.push({ type: "output", text: `${name}: ${l}` }));
              }
            }
            if (results.length > 0) {
              addOutput(results);
            } else {
              addOutput([{ type: "output", text: "一致する文字列が見つかりませんでした。" }]);
            }
          }
        } else {
          const fPath = getAbsolutePath(cwd, fileArg);
          const node = navigateFS(fs, fPath);
          if (node && node.content) {
            const lines = node.content.split("\n").filter((l) => l.includes(needle));
            if (lines.length > 0) {
              addOutput(lines.map((l) => ({ type: "output", text: l })));
            } else {
              addOutput([{ type: "output", text: "一致する文字列が見つかりませんでした。" }]);
            }
          } else {
            addOutput([{ type: "error", text: `ファイルが見つかりません: ${fileArg}` }]);
          }
        }

        if (isRedirect) {
          const redMatch = raw.match(/>\s*(\S+)/);
          if (redMatch) {
            setFs((prev) => {
              const newFs = JSON.parse(JSON.stringify(prev));
              const children = getNodeChildren(newFs, cwd);
              if (children) {
                children[redMatch[1]] = { type: "file", size: 256, content: "（リダイレクト出力結果）" };
                addOutput([{ type: "hint", text: `→ 結果を ${redMatch[1]} に出力しました。` }]);
              }
              return newFs;
            });
          }
        }
        break;
      }
      case "echo": {
        addOutput([{ type: "output", text: args }]);
        break;
      }
      case "tree": {
        const treeTarget = args ? getAbsolutePath(cwd, args) : cwd;
        const renderTree = (node, prefix = "", isLast = true) => {
          const results = [];
          if (!node || !node.children) return results;
          const entries = Object.entries(node.children);
          entries.forEach(([name, item], i) => {
            const last = i === entries.length - 1;
            const connector = last ? "└── " : "├── ";
            const icon = item.type === "dir" ? "📁 " : "📄 ";
            results.push({ type: item.type === "dir" ? "dir-entry" : "file-entry", text: `${prefix}${connector}${icon}${name}` });
            if (item.type === "dir") {
              results.push(...renderTree(item, prefix + (last ? "    " : "│   "), last));
            }
          });
          return results;
        };
        const treeNode = navigateFS(fs, treeTarget);
        if (treeNode) {
          addOutput([{ type: "dir-entry", text: treeTarget }, ...renderTree(treeNode)]);
        }
        break;
      }
      case "ipconfig": {
        addOutput([
          { type: "output", text: "" },
          { type: "output", text: "Windows IP Configuration" },
          { type: "output", text: "" },
          { type: "output", text: "Ethernet adapter ローカルエリア接続:" },
          { type: "output", text: "" },
          { type: "output", text: "   接続固有のDNSサフィックス. . . . : local" },
          { type: "output", text: "   IPv4 アドレス. . . . . . . . . . : 192.168.1.100" },
          { type: "output", text: "   サブネットマスク . . . . . . . . : 255.255.255.0" },
          { type: "output", text: "   デフォルトゲートウェイ . . . . . : 192.168.1.1" },
          { type: "output", text: "" },
        ]);
        break;
      }
      case "ping": {
        const target = args.split(/\s+/)[0] || "";
        if (!target) { addOutput([{ type: "error", text: "構文: ping ホスト名" }]); break; }
        addOutput([
          { type: "output", text: `\n${target} に ping を送信しています (32 バイトのデータ):` },
          { type: "output", text: `${target} からの応答: バイト数=32 時間=3ms TTL=64` },
          { type: "output", text: `${target} からの応答: バイト数=32 時間=2ms TTL=64` },
          { type: "output", text: `${target} からの応答: バイト数=32 時間=4ms TTL=64` },
          { type: "output", text: `${target} からの応答: バイト数=32 時間=2ms TTL=64` },
          { type: "output", text: "" },
          { type: "output", text: `${target} の ping 統計:` },
          { type: "output", text: "    パケット数: 送信=4, 受信=4, 損失=0 (0% の損失)" },
          { type: "output", text: "ラウンドトリップの概算時間 (ミリ秒):" },
          { type: "output", text: "    最小=2ms, 最大=4ms, 平均=2ms" },
        ]);
        break;
      }
      case "netstat": {
        addOutput([
          { type: "output", text: "\nアクティブな接続" },
          { type: "output", text: "  プロトコル  ローカルアドレス      外部アドレス            状態" },
          { type: "output", text: "  TCP         192.168.1.100:49152   52.84.125.38:443       ESTABLISHED" },
          { type: "output", text: "  TCP         192.168.1.100:49153   140.82.121.4:443       ESTABLISHED" },
          { type: "output", text: "  TCP         192.168.1.100:49154   172.217.175.110:443    TIME_WAIT" },
          { type: "output", text: "  TCP         0.0.0.0:135           0.0.0.0:0              LISTENING" },
          { type: "output", text: "  TCP         0.0.0.0:445           0.0.0.0:0              LISTENING" },
          { type: "output", text: "  UDP         192.168.1.100:137     *:*" },
          { type: "output", text: "  UDP         192.168.1.100:138     *:*" },
        ]);
        break;
      }
      case "tasklist": {
        addOutput([
          { type: "output", text: "\nイメージ名                     PID  セッション名  メモリ使用量" },
          { type: "output", text: "========================= ======== ============ ============" },
          { type: "output", text: "System Idle Process              0 Services            8 K" },
          { type: "output", text: "System                           4 Services        1,024 K" },
          { type: "output", text: "svchost.exe                   1048 Services       18,432 K" },
          { type: "output", text: "explorer.exe                  4256 Console        85,760 K" },
          { type: "output", text: "chrome.exe                    6720 Console       312,064 K" },
          { type: "output", text: "cmd.exe                       8840 Console         4,096 K" },
          { type: "output", text: "notepad.exe                   9124 Console         8,192 K" },
        ]);
        break;
      }
      case "systeminfo": {
        addOutput([
          { type: "output", text: "\nホスト名:                 DESKTOP-CMD" },
          { type: "output", text: "OS 名:                    Microsoft Windows 10 Pro" },
          { type: "output", text: "OS バージョン:            10.0.22631 Build 22631" },
          { type: "output", text: "システムの種類:           x64-based PC" },
          { type: "output", text: "プロセッサ:               Intel Core i7-12700K" },
          { type: "output", text: "物理メモリの合計:         32,768 MB" },
          { type: "output", text: "利用できる物理メモリ:     18,432 MB" },
          { type: "output", text: "ネットワーク カード:      1 NIC(s) インストール済み" },
        ]);
        break;
      }
      default: {
        addOutput([{ type: "error", text: `'${cmd}' は、内部コマンドまたは外部コマンド、操作可能なプログラムまたはバッチ ファイルとして認識されていません。` }]);
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      executeCommand(inputValue);
      setInputValue("");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cmdHistory.length > 0) {
        const newIdx = cmdHistIdx < cmdHistory.length - 1 ? cmdHistIdx + 1 : cmdHistIdx;
        setCmdHistIdx(newIdx);
        setInputValue(cmdHistory[cmdHistory.length - 1 - newIdx] || "");
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (cmdHistIdx > 0) {
        const newIdx = cmdHistIdx - 1;
        setCmdHistIdx(newIdx);
        setInputValue(cmdHistory[cmdHistory.length - 1 - newIdx] || "");
      } else {
        setCmdHistIdx(-1);
        setInputValue("");
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const children = getNodeChildren(fs, cwd);
      if (children && inputValue) {
        const parts = inputValue.split(/\s+/);
        const last = parts[parts.length - 1];
        const matches = Object.keys(children).filter((n) => n.toLowerCase().startsWith(last.toLowerCase()));
        if (matches.length === 1) {
          parts[parts.length - 1] = matches[0];
          setInputValue(parts.join(" "));
        }
      }
    }
  };

  const filteredSearch = searchQuery.trim()
    ? reverseSearchDB.filter((item) => item.query.includes(searchQuery) || item.cmd.includes(searchQuery) || item.desc.includes(searchQuery))
    : reverseSearchDB;

  const renderFSTree = (node, name, path = "", depth = 0) => {
    if (!node) return null;
    const isDir = node.type === "dir" || node.children;
    const fullPath = path ? `${path}\\${name}` : name;
    const isActive = cwd === fullPath || cwd.startsWith(fullPath + "\\");

    return (
      <div key={fullPath} style={{ marginLeft: depth * 14 }}>
        <div
          style={{
            padding: "2px 6px",
            fontSize: "12px",
            fontFamily: "'Fira Code', 'Cascadia Code', monospace",
            color: isActive ? "#00ff41" : isDir ? "#00bfff" : "#888",
            background: cwd === fullPath ? "rgba(0,255,65,0.08)" : "transparent",
            borderLeft: cwd === fullPath ? "2px solid #00ff41" : "2px solid transparent",
            cursor: "default",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {isDir ? "📁 " : "📄 "}
          {name}
          {!isDir && node.size ? ` (${formatSize(node.size)})` : ""}
        </div>
        {isDir && isActive && node.children &&
          Object.entries(node.children).map(([childName, child]) =>
            renderFSTree(child, childName, fullPath, depth + 1)
          )}
      </div>
    );
  };

  const lineStyles = {
    system: { color: "#888" },
    output: { color: "#cccccc" },
    error: { color: "#ff4444" },
    success: { color: "#00ff41" },
    hint: { color: "#ffdd00" },
    explain: { color: "#00bfff" },
    help: { color: "#bb86fc" },
    "dir-entry": { color: "#00bfff" },
    "file-entry": { color: "#cccccc" },
    prompt: { color: "#00ff41" },
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100vh",
        background: "#0a0a0f",
        fontFamily: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
        color: "#cccccc",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* Scanline effect */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,65,0.015) 2px, rgba(0,255,65,0.015) 4px)",
          pointerEvents: "none",
          zIndex: 999,
        }}
      />

      {/* Header */}
      <div
        style={{
          background: "linear-gradient(180deg, #111118 0%, #0d0d14 100%)",
          borderBottom: "1px solid #1a1a2e",
          padding: "10px 16px",
          display: "flex",
          alignItems: "center",
          gap: "16px",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "20px" }}>⌨</span>
          <span
            style={{
              fontSize: "16px",
              fontWeight: "bold",
              background: "linear-gradient(90deg, #00ff41, #00bfff)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              letterSpacing: "2px",
            }}
          >
            CMD MASTER
          </span>
          <span style={{ fontSize: "10px", color: "#444", marginLeft: "4px" }}>v2.0</span>
        </div>
        <div style={{ display: "flex", gap: "2px", flex: 1 }}>
          {[
            { id: "terminal", label: "TERMINAL", icon: ">" },
            { id: "scenarios", label: "MISSIONS", icon: "⚡" },
            { id: "search", label: "LOOKUP", icon: "🔍" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: "6px 16px",
                background: activeTab === tab.id ? "rgba(0,255,65,0.1)" : "transparent",
                border: activeTab === tab.id ? "1px solid rgba(0,255,65,0.3)" : "1px solid transparent",
                borderRadius: "4px",
                color: activeTab === tab.id ? "#00ff41" : "#555",
                cursor: "pointer",
                fontSize: "11px",
                fontFamily: "inherit",
                letterSpacing: "1.5px",
                transition: "all 0.2s",
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
        {glitchText && (
          <span style={{ color: "#00ff4133", fontSize: "10px", fontFamily: "monospace" }}>
            {glitchText}
          </span>
        )}
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Left Panel: Terminal / Scenarios / Search */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {activeTab === "terminal" && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              {/* Active scenario banner */}
              {activeScenario && (
                <div
                  style={{
                    background: "linear-gradient(90deg, rgba(255,221,0,0.08), rgba(255,68,68,0.05))",
                    borderBottom: "1px solid rgba(255,221,0,0.2)",
                    padding: "8px 16px",
                    fontSize: "12px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <div>
                    <span style={{ color: "#ffdd00" }}>⚡ ACTIVE MISSION: </span>
                    <span style={{ color: "#fff" }}>{scenarios.find((s) => s.id === activeScenario)?.title}</span>
                    <span style={{ color: "#888", marginLeft: "12px" }}>
                      {scenarios.find((s) => s.id === activeScenario)?.description}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      onClick={() => setShowHint(!showHint)}
                      style={{
                        background: "rgba(255,221,0,0.1)",
                        border: "1px solid rgba(255,221,0,0.3)",
                        color: "#ffdd00",
                        padding: "2px 10px",
                        borderRadius: "3px",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontFamily: "inherit",
                      }}
                    >
                      💡 HINT
                    </button>
                    <button
                      onClick={() => { setActiveScenario(null); setShowHint(false); }}
                      style={{
                        background: "rgba(255,68,68,0.1)",
                        border: "1px solid rgba(255,68,68,0.3)",
                        color: "#ff4444",
                        padding: "2px 10px",
                        borderRadius: "3px",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontFamily: "inherit",
                      }}
                    >
                      ✕ ABORT
                    </button>
                  </div>
                </div>
              )}
              {showHint && activeScenario && (
                <div
                  style={{
                    background: "rgba(255,221,0,0.05)",
                    borderBottom: "1px solid rgba(255,221,0,0.1)",
                    padding: "8px 16px",
                    fontSize: "12px",
                    color: "#ffdd00",
                    flexShrink: 0,
                  }}
                >
                  💡 {scenarios.find((s) => s.id === activeScenario)?.hint}
                </div>
              )}

              {/* Terminal Output */}
              <div
                ref={termRef}
                onClick={() => inputRef.current?.focus()}
                style={{
                  flex: 1,
                  overflow: "auto",
                  padding: "12px 16px",
                  fontSize: "13px",
                  lineHeight: "1.6",
                  cursor: "text",
                }}
              >
                {history.map((line, i) => (
                  <div key={i} style={{ ...lineStyles[line.type], whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
                    {line.type === "prompt" ? (
                      <>
                        <span style={{ color: "#00ff41" }}>{line.text}</span>
                        <span style={{ color: "#fff" }}>{line.cmd}</span>
                      </>
                    ) : (
                      line.text
                    )}
                  </div>
                ))}
                {/* Input line */}
                <div style={{ display: "flex", alignItems: "center" }}>
                  <span style={{ color: "#00ff41", whiteSpace: "nowrap" }}>{cwd}&gt;</span>
                  <input
                    ref={inputRef}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    autoFocus
                    spellCheck={false}
                    style={{
                      flex: 1,
                      background: "transparent",
                      border: "none",
                      outline: "none",
                      color: "#fff",
                      fontFamily: "inherit",
                      fontSize: "13px",
                      caretColor: "#00ff41",
                      padding: 0,
                      marginLeft: "1px",
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "scenarios" && (
            <div style={{ flex: 1, overflow: "auto", padding: "16px" }}>
              <div style={{ marginBottom: "20px" }}>
                <h2
                  style={{
                    fontSize: "18px",
                    color: "#00ff41",
                    margin: "0 0 4px 0",
                    letterSpacing: "2px",
                  }}
                >
                  ⚡ MISSION SELECT
                </h2>
                <p style={{ fontSize: "12px", color: "#555", margin: 0 }}>
                  実戦的なシナリオで Windows コマンドプロンプトをマスターせよ
                </p>
              </div>

              <div style={{ display: "grid", gap: "10px" }}>
                {scenarios.map((sc) => {
                  const done = completedScenarios.has(sc.id);
                  return (
                    <div
                      key={sc.id}
                      style={{
                        background: done ? "rgba(0,255,65,0.03)" : "rgba(255,255,255,0.02)",
                        border: `1px solid ${done ? "rgba(0,255,65,0.2)" : "rgba(255,255,255,0.06)"}`,
                        borderRadius: "6px",
                        padding: "14px 16px",
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        transition: "all 0.2s",
                      }}
                    >
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "50%",
                          background: done ? "rgba(0,255,65,0.15)" : "rgba(255,255,255,0.04)",
                          border: `1px solid ${done ? "#00ff41" : "#333"}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "14px",
                          flexShrink: 0,
                        }}
                      >
                        {done ? "✓" : sc.id}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                          <span
                            style={{
                              fontSize: "10px",
                              color: sc.diffColor,
                              border: `1px solid ${sc.diffColor}44`,
                              padding: "1px 6px",
                              borderRadius: "3px",
                              letterSpacing: "1px",
                            }}
                          >
                            {sc.difficulty}
                          </span>
                          <span style={{ fontSize: "13px", color: "#ddd", fontWeight: "bold" }}>{sc.title}</span>
                        </div>
                        <p style={{ fontSize: "12px", color: "#777", margin: 0 }}>{sc.description}</p>
                      </div>
                      <button
                        onClick={() => {
                          setActiveScenario(sc.id);
                          setActiveTab("terminal");
                          setShowHint(false);
                          addOutput([
                            { type: "system", text: "" },
                            { type: "system", text: `════════════════════════════════════════` },
                            { type: "hint", text: `⚡ MISSION ${sc.id}: ${sc.title}` },
                            { type: "system", text: `難易度: ${sc.difficulty}` },
                            { type: "system", text: `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━` },
                            { type: "output", text: sc.description },
                            { type: "system", text: `════════════════════════════════════════` },
                            { type: "system", text: "" },
                          ]);
                        }}
                        disabled={done}
                        style={{
                          padding: "6px 16px",
                          background: done ? "transparent" : "rgba(0,255,65,0.1)",
                          border: `1px solid ${done ? "#333" : "rgba(0,255,65,0.3)"}`,
                          borderRadius: "4px",
                          color: done ? "#555" : "#00ff41",
                          cursor: done ? "default" : "pointer",
                          fontSize: "11px",
                          fontFamily: "inherit",
                          letterSpacing: "1px",
                        }}
                      >
                        {done ? "CLEARED" : "START →"}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Progress bar */}
              <div style={{ marginTop: "20px", padding: "12px", background: "rgba(255,255,255,0.02)", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.06)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <span style={{ fontSize: "11px", color: "#555", letterSpacing: "1px" }}>COMPLETION</span>
                  <span style={{ fontSize: "11px", color: "#00ff41" }}>
                    {completedScenarios.size}/{scenarios.length}
                  </span>
                </div>
                <div style={{ height: "4px", background: "#1a1a2e", borderRadius: "2px", overflow: "hidden" }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${(completedScenarios.size / scenarios.length) * 100}%`,
                      background: "linear-gradient(90deg, #00ff41, #00bfff)",
                      borderRadius: "2px",
                      transition: "width 0.5s",
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "search" && (
            <div style={{ flex: 1, overflow: "auto", padding: "16px" }}>
              <div style={{ marginBottom: "16px" }}>
                <h2 style={{ fontSize: "18px", color: "#00bfff", margin: "0 0 4px 0", letterSpacing: "2px" }}>
                  🔍 REVERSE LOOKUP
                </h2>
                <p style={{ fontSize: "12px", color: "#555", margin: "0 0 12px 0" }}>
                  やりたいことを日本語で入力 → 最適なコマンドを提案
                </p>
                <div style={{ position: "relative" }}>
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="例: ファイルを探す、接続テスト、プロセスを終了..."
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      background: "rgba(0,191,255,0.05)",
                      border: "1px solid rgba(0,191,255,0.2)",
                      borderRadius: "6px",
                      color: "#fff",
                      fontSize: "13px",
                      fontFamily: "inherit",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                {filteredSearch.map((item, i) => (
                  <div
                    key={i}
                    style={{
                      background: "rgba(255,255,255,0.02)",
                      border: "1px solid rgba(255,255,255,0.06)",
                      borderRadius: "6px",
                      padding: "12px 14px",
                      transition: "all 0.2s",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                      <span style={{ fontSize: "12px", color: "#888" }}>「{item.query}」</span>
                      <span style={{ fontSize: "10px", color: "#444" }}>→</span>
                    </div>
                    <div
                      style={{
                        fontFamily: "'Fira Code', monospace",
                        fontSize: "13px",
                        color: "#00ff41",
                        background: "rgba(0,0,0,0.3)",
                        padding: "8px 10px",
                        borderRadius: "4px",
                        marginBottom: "6px",
                        cursor: "pointer",
                        border: "1px solid rgba(0,255,65,0.1)",
                      }}
                      onClick={() => {
                        setInputValue(item.cmd.split(" ")[0]);
                        setActiveTab("terminal");
                        setTimeout(() => inputRef.current?.focus(), 100);
                      }}
                    >
                      &gt; {item.cmd}
                    </div>
                    <p style={{ fontSize: "11px", color: "#888", margin: "0 0 4px 0" }}>{item.desc}</p>
                    <p style={{ fontSize: "10px", color: "#555", margin: 0 }}>
                      <span style={{ color: "#666" }}>オプション:</span> {item.options}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel: File System Visualization */}
        <div
          style={{
            width: "260px",
            borderLeft: "1px solid #1a1a2e",
            background: "rgba(0,0,0,0.2)",
            overflow: "auto",
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              padding: "10px 12px",
              borderBottom: "1px solid #1a1a2e",
              fontSize: "11px",
              color: "#555",
              letterSpacing: "1.5px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              flexShrink: 0,
            }}
          >
            <span style={{ color: "#00bfff" }}>◉</span> FILE SYSTEM
          </div>
          <div style={{ flex: 1, overflow: "auto", padding: "6px 4px" }}>
            {Object.entries(fs).map(([drive, node]) => renderFSTree(node, drive, ""))}
          </div>
          <div
            style={{
              padding: "8px 12px",
              borderTop: "1px solid #1a1a2e",
              fontSize: "10px",
              color: "#444",
              flexShrink: 0,
            }}
          >
            <div style={{ marginBottom: "2px" }}>
              <span style={{ color: "#00ff41" }}>●</span> CWD: {cwd}
            </div>
            <div>
              <span style={{ color: "#00bfff" }}>●</span> 📁 = フォルダ　📄 = ファイル
            </div>
          </div>
        </div>
      </div>

      {/* Status bar */}
      <div
        style={{
          background: "#111118",
          borderTop: "1px solid #1a1a2e",
          padding: "4px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "10px",
          color: "#444",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", gap: "16px" }}>
          <span>
            <span style={{ color: "#00ff41" }}>●</span> CONNECTED
          </span>
          <span>Tab=補完 | ↑↓=履歴 | help=一覧</span>
        </div>
        <div style={{ display: "flex", gap: "16px" }}>
          <span>MISSIONS: {completedScenarios.size}/{scenarios.length}</span>
          <span>CMD MASTER v2.0</span>
        </div>
      </div>
    </div>
  );
}
