export const LANGUAGES = [
  { id: "cpp", label: "C++17" },
  { id: "py", label: "Python 3" },
  { id: "java", label: "Java" },
  { id: "js", label: "JavaScript" },
];

export const languageLabel = (id) =>
  LANGUAGES.find((l) => l.id === normalizeLanguage(id))?.label || id;

/** Older snippets were saved as "javascript". */
export const normalizeLanguage = (id) => ({ javascript: "js", python: "py", "c++": "cpp" })[id] || id;

export const TEMPLATES = {
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    
}
`,
  py: `import sys
input = sys.stdin.readline

`,
  java: `import java.util.*;
import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));

    }
}
`,
  js: `const lines = require("fs").readFileSync(0, "utf8").split("\\n");

`,
};

export const HELLO = {
  cpp: `#include <iostream>
using namespace std;

int main() {
    string name;
    cin >> name;
    cout << "Hello, " << name << "\\n";
}
`,
  py: `name = input()
print(f"Hello, {name}")
`,
  java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        String name = new Scanner(System.in).next();
        System.out.println("Hello, " + name);
    }
}
`,
  js: `const name = require("fs").readFileSync(0, "utf8").trim();
console.log(\`Hello, \${name}\`);
`,
};
