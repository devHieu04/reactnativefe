import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import LoginScreen from "./src/screens/LoginScreen";
import UserListScreen from "./src/screens/UserListScreen";
import AddUserScreen from "./src/screens/AddUserScreen";
import EditUserScreen from "./src/screens/EditUserScreen";
import "./global.css";

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerStyle: {
            backgroundColor: "#3B82F6"
          },
          headerTintColor: "#fff",
          headerTitleStyle: {
            fontWeight: "bold"
          }
        }}
      >
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="UserList"
          component={UserListScreen}
          options={{
            title: "Quản lý người dùng",
            headerLeft: () => null
          }}
        />
        <Stack.Screen
          name="AddUser"
          component={AddUserScreen}
          options={{ title: "Thêm người dùng", headerBackTitle: "Quay lại" }}
        />
        <Stack.Screen
          name="EditUser"
          component={EditUserScreen}
          options={{ title: "Chỉnh sửa", headerBackTitle: "Quay lại" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
