#!/usr/bin/env bash
# Runs each cURL command for the assignment and saves the command with its output.
# Restart the server (npm start) first, then: bash capture-outputs.sh <github-username>
set -u
GH_USER="${1:?Usage: bash capture-outputs.sh <github-username>}"
B=http://localhost:5000
J='Content-Type: application/json'

curl -s -o /dev/null "$B/booksdb" || { echo "Server is not running. Run 'npm start' in another terminal first."; exit 1; }

run() { # run <file> <command>
  printf '%s\n' "$2" > "$1"
  eval "$2" >> "$1" 2>&1
  printf '\n' >> "$1"
  echo "----- $1"; cat "$1"
}

rm -f cookies.txt
run githubrepo      "curl -s https://api.github.com/repos/$GH_USER/expressBookReviews | grep -E '\"(full_name|fork)\"'"
grep -q '"ibm-developer-skills-network/expressBookReviews"' githubrepo || echo "WARNING: githubrepo does not show the IBM fork. Check the username and that you forked the repository."
run getallbooks     "curl -s $B/"
run getbooksbyISBN  "curl -s $B/isbn/1"
run getbooksbyauthor "curl -s $B/author/Unknown"
run getbooksbytitle "curl -s $B/title/Things%20Fall%20Apart"
run getbookreview   "curl -s $B/review/1"
run register        "curl -s -X POST -H '$J' -d '{\"username\":\"mutsa\",\"password\":\"demo123\"}' $B/register"
run login           "curl -s -c cookies.txt -X POST -H '$J' -d '{\"username\":\"mutsa\",\"password\":\"demo123\"}' $B/customer/login"
run reviewadded     "curl -s -b cookies.txt -X PUT '$B/customer/auth/review/1?review=A%20powerful%20and%20moving%20classic'"
run deletereview    "curl -s -b cookies.txt -X DELETE $B/customer/auth/review/1"
rm -f cookies.txt
