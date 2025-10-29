import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  RefreshControl,
  StyleSheet,
  TextInput,
  Platform,
} from "react-native";
import { userAPI, User } from "../services/api";
import { useFocusEffect } from "@react-navigation/native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

const UserListScreen = ({ navigation }: any) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  const loadUsers = async (pageNum: number = 1, searchKeyword: string = "") => {
    try {
      if (pageNum === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const [usersResponse, currentUserData] = await Promise.all([
        userAPI.getAllUsers({
          page: pageNum,
          limit: 10,
          keyword: searchKeyword.trim() || undefined,
        }),
        userAPI.getCurrentUser(),
      ]);

      if (pageNum === 1) {
        setUsers(usersResponse.data);
      } else {
        setUsers((prev) => [...prev, ...usersResponse.data]);
      }

      setCurrentUser(currentUserData);
      setTotalPages(usersResponse.totalPages);
      setTotal(usersResponse.total);
      setPage(pageNum);
    } catch (error) {
      Alert.alert("Lỗi", "Không thể tải danh sách người dùng");
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  // Debounce search effect
  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      loadUsers(1, keyword);
    }, 500); // 500ms delay

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [keyword]);

  useEffect(() => {
    loadUsers(1, "");
  }, []);

  // Reload khi quay lại màn hình
  useFocusEffect(
    useCallback(() => {
      loadUsers(1, keyword);
    }, [])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadUsers(1, keyword);
  }, [keyword]);

  const handleRefresh = () => {
    setKeyword("");
    loadUsers(1, "");
  };

  const handleExportCSV = async () => {
    try {
      // Lấy tất cả users
      const allUsersResponse = await userAPI.getAllUsers({
        page: 1,
        limit: 10000, // Lấy tất cả
        keyword: keyword.trim() || undefined,
      });

      const allUsers = allUsersResponse.data;

      if (allUsers.length === 0) {
        Alert.alert("Thông báo", "Không có dữ liệu để xuất");
        return;
      }

      // Tạo CSV content
      const csvHeader = "STT,Tên đăng nhập,Email\n";
      const csvRows = allUsers.map((user, index) => {
        return `${index + 1},"${user.username}","${user.email}"`;
      });
      const csvContent = csvHeader + csvRows.join("\n");

      // Tạo file name với timestamp
      const timestamp = new Date().getTime();
      const fileName = `users_export_${timestamp}.csv`;

      // Sử dụng API mới của expo-file-system
      const file = new File(Paths.document, fileName);

      // Tạo và ghi file
      file.create();
      file.write(csvContent);

      // Lấy URI để chia sẻ
      const fileUri = file.uri;

      // Chia sẻ file
      if (Platform.OS === "android" || Platform.OS === "ios") {
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(fileUri);
        } else {
          Alert.alert("Thành công", `File đã được lưu tại: ${fileUri}`);
        }
      }
    } catch (error) {
      console.error("Export CSV error:", error);
      Alert.alert("Lỗi", "Không thể xuất file CSV");
    }
  };

  const handleLoadMore = () => {
    if (!loadingMore && page < totalPages) {
      loadUsers(page + 1, keyword);
    }
  };

  const handleLogout = () => {
    Alert.alert("Đăng xuất", "Bạn có chắc muốn đăng xuất?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Đăng xuất",
        style: "destructive",
        onPress: async () => {
          await userAPI.logout();
          navigation.replace("Login");
        }
      }
    ]);
  };

  const handleDeleteUser = (userId: string, username: string) => {
    Alert.alert(
      "Xóa người dùng",
      `Bạn có chắc muốn xóa người dùng "${username}"?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            try {
              await userAPI.deleteUser(userId);
              Alert.alert("Thành công", "Đã xóa người dùng");
              loadUsers();
            } catch (error) {
              Alert.alert("Lỗi", "Không thể xóa người dùng");
            }
          }
        }
      ]
    );
  };

  const renderUserItem = ({ item }: { item: User }) => {
    const isCurrentUser = currentUser?._id === item._id;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          {/* Avatar */}
          <View style={styles.avatarSection}>
            {item.image ? (
              <Image
                source={{ uri: `http://localhost:3000${item.image}` }}
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {item.username.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          {/* User Info */}
          <View style={styles.userInfo}>
            <View style={styles.userNameRow}>
              <Text style={styles.username}>{item.username}</Text>
              {isCurrentUser && (
                <View style={styles.youBadge}>
                  <Text style={styles.youBadgeText}>Bạn</Text>
                </View>
              )}
            </View>
            <Text style={styles.email}>{item.email}</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => navigation.navigate("EditUser", { user: item })}
          >
            <Text style={styles.editButtonText}>Chỉnh sửa</Text>
          </TouchableOpacity>
          {!isCurrentUser && (
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDeleteUser(item._id, item.username)}
            >
              <Text style={styles.deleteButtonText}>Xóa</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerSubtitle}>
            {total} người dùng{page > 1 ? ` - Trang ${page}/${totalPages}` : ""}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.exportButton}
            onPress={handleExportCSV}
          >
            <Text style={styles.exportButtonText}>Xuất CSV</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={handleRefresh}
          >
            <Text style={styles.refreshButtonText}>Làm mới</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate("AddUser")}
          >
            <Text style={styles.addButtonText}>Thêm mới</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutButtonText}>Đăng xuất</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm kiếm theo tên hoặc email..."
          placeholderTextColor="#9CA3AF"
          value={keyword}
          onChangeText={setKeyword}
          returnKeyType="search"
        />
        {keyword.length > 0 && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={() => setKeyword("")}
          >
            <Text style={styles.clearButtonText}>Xóa</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* User List */}
      <FlatList
        data={users}
        keyExtractor={(item) => item._id}
        renderItem={renderUserItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.loadingMore}>
              <ActivityIndicator size="small" color="#3B82F6" />
              <Text style={styles.loadingMoreText}>Đang tải thêm...</Text>
            </View>
          ) : page < totalPages ? (
            <TouchableOpacity
              style={styles.loadMoreButton}
              onPress={handleLoadMore}
            >
              <Text style={styles.loadMoreText}>
                Tải thêm (Trang {page + 1}/{totalPages})
              </Text>
            </TouchableOpacity>
          ) : null
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {keyword
                  ? `Không tìm thấy kết quả cho "${keyword}"`
                  : "Chưa có người dùng nào"}
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#6B7280",
  },
  header: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 3,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1F2937",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 2,
  },
  headerRight: {
    flexDirection: "row",
    gap: 8,
  },
  exportButton: {
    backgroundColor: "#059669",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 6,
  },
  exportButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  refreshButton: {
    backgroundColor: "#6B7280",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 6,
  },
  refreshButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  addButton: {
    backgroundColor: "#10B981",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 6,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  logoutButton: {
    backgroundColor: "#EF4444",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  logoutButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  listContent: {
    padding: 16,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  cardHeader: {
    flexDirection: "row",
    marginBottom: 16,
  },
  avatarSection: {
    marginRight: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: "#E5E7EB",
  },
  avatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#3B82F6",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#93C5FD",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "bold",
  },
  userInfo: {
    flex: 1,
    justifyContent: "center",
  },
  userNameRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: 6,
  },
  username: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1F2937",
    marginRight: 8,
  },
  adminBadge: {
    backgroundColor: "#F97316",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 6,
  },
  adminBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  youBadge: {
    backgroundColor: "#8B5CF6",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  youBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  email: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 4,
  },
  dateText: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  cardActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  editButton: {
    backgroundColor: "#3B82F6",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginRight: 8,
  },
  editButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  deleteButton: {
    backgroundColor: "#EF4444",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  deleteButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  emptyContainer: {
    padding: 40,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#9CA3AF",
  },
  searchContainer: {
    flexDirection: "row",
    padding: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    alignItems: "center",
  },
  searchInput: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    marginRight: 8,
  },
  searchButton: {
    backgroundColor: "#3B82F6",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  searchButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  clearButton: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  clearButtonText: {
    color: "#6B7280",
    fontSize: 14,
    fontWeight: "600",
  },
  loadingMore: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20,
  },
  loadingMoreText: {
    marginLeft: 10,
    fontSize: 14,
    color: "#6B7280",
  },
  loadMoreButton: {
    backgroundColor: "#EFF6FF",
    marginHorizontal: 16,
    marginVertical: 12,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#DBEAFE",
  },
  loadMoreText: {
    color: "#3B82F6",
    fontSize: 14,
    fontWeight: "600",
  },
});

export default UserListScreen;
