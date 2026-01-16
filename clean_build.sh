#!/bin/bash
# Скрипт для очистки перед сборкой

echo "🧹 Очистка процессов..."
killall -9 xcodebuild Xcode com.apple.CoreSimulator.CoreSimulatorService 2>/dev/null || true

echo "🧹 Очистка DerivedData..."
rm -rf ~/Library/Developer/Xcode/DerivedData/* 2>/dev/null || true
rm -rf ios/DerivedDataCustom/* 2>/dev/null || true

echo "🧹 Очистка build папок..."
# Принудительное удаление с изменением прав доступа
if [ -d "ios/build" ]; then
  chmod -R u+w ios/build 2>/dev/null || true
  find ios/build -type f -exec chmod 644 {} \; 2>/dev/null || true
  find ios/build -type d -exec chmod 755 {} \; 2>/dev/null || true
  lsof +D ios/build 2>/dev/null | grep -v COMMAND | awk '{print $2}' | xargs kill -9 2>/dev/null || true
  sleep 1
  rm -rf ios/build 2>/dev/null || true
  echo "   ✅ ios/build удалена"
else
  echo "   ℹ️  ios/build не существует"
fi

echo "🧹 Удаление lock файлов..."
find ~/Library/Developer/Xcode/DerivedData -name "*.lock" -delete 2>/dev/null || true

echo "✅ Очистка завершена! Теперь можно собирать проект."
